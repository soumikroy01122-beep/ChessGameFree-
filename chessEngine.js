/* ============================================================================
 * chessEngine.js
 * Self-contained, zero-dependency Chess rules engine + Built-in AI (alpha-beta,
 * quiescence search, MVV-LVA, piece-square tables, ELO calibration).
 * Works in both browsers (window.Chess, window.ChessAI) and Node.js.
 * ============================================================================ */

(function (root) {
  'use strict';

  const FILES = 'abcdefgh';
  const RANKS = '87654321';
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const PIECE_TYPES = ['p', 'n', 'b', 'r', 'q', 'k'];
  const PROMO_TYPES = ['q', 'r', 'b', 'n'];

  const KNIGHT_DIRS = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1]
  ];
  const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const KING_DIRS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1]
  ];

  function inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  function sqToRC(sq) {
    if (typeof sq !== 'string' || sq.length !== 2) return null;
    const c = FILES.indexOf(sq[0]);
    const r = RANKS.indexOf(sq[1]);
    if (c === -1 || r === -1) return null;
    return { r, c };
  }

  function rcToSq(r, c) {
    return FILES[c] + RANKS[r];
  }

  function oppColor(color) {
    return color === 'w' ? 'b' : 'w';
  }

  function cloneCastling(c) {
    return { K: c.K, Q: c.Q, k: c.k, q: c.q };
  }

  function cloneBoard(b) {
    const out = new Array(8);
    for (let r = 0; r < 8; r++) {
      out[r] = b[r].slice();
    }
    return out;
  }

  // Piece encoded as { type: 'p'..'k', color: 'w'|'b' } or null in public API,
  // and single char ('P','N','B','R','Q','K','p','n','b','r','q','k', or null) internally.
  function pieceColor(ch) {
    if (!ch) return null;
    return ch === ch.toUpperCase() ? 'w' : 'b';
  }

  function pieceType(ch) {
    return ch ? ch.toLowerCase() : null;
  }

  function makeChar(type, color) {
    return color === 'w' ? type.toUpperCase() : type.toLowerCase();
  }

  /* --------------------------------------------------------------------------
   * Low-level board operations (shared by Chess and ChessAI for speed)
   * -------------------------------------------------------------------------- */

  function findKingRC(board, color) {
    const target = color === 'w' ? 'K' : 'k';
    for (let r = 0; r < 8; r++) {
      const row = board[r];
      for (let c = 0; c < 8; c++) {
        if (row[c] === target) return { r, c };
      }
    }
    return null;
  }

  function isSquareAttacked(board, r, c, byColor) {
    // Pawn attacks
    const pawnChar = byColor === 'w' ? 'P' : 'p';
    const pawnRow = byColor === 'w' ? r + 1 : r - 1;
    if (pawnRow >= 0 && pawnRow < 8) {
      if (c > 0 && board[pawnRow][c - 1] === pawnChar) return true;
      if (c < 7 && board[pawnRow][c + 1] === pawnChar) return true;
    }

    // Knight attacks
    const knightChar = byColor === 'w' ? 'N' : 'n';
    for (let i = 0; i < 8; i++) {
      const nr = r + KNIGHT_DIRS[i][0];
      const nc = c + KNIGHT_DIRS[i][1];
      if (inBounds(nr, nc) && board[nr][nc] === knightChar) return true;
    }

    // King attacks
    const kingChar = byColor === 'w' ? 'K' : 'k';
    for (let i = 0; i < 8; i++) {
      const kr = r + KING_DIRS[i][0];
      const kc = c + KING_DIRS[i][1];
      if (inBounds(kr, kc) && board[kr][kc] === kingChar) return true;
    }

    // Diagonal sliders (bishop / queen)
    const bishopChar = byColor === 'w' ? 'B' : 'b';
    const queenChar = byColor === 'w' ? 'Q' : 'q';
    for (let i = 0; i < 4; i++) {
      const dr = BISHOP_DIRS[i][0];
      const dc = BISHOP_DIRS[i][1];
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const ch = board[nr][nc];
        if (ch) {
          if (ch === bishopChar || ch === queenChar) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    // Orthogonal sliders (rook / queen)
    const rookChar = byColor === 'w' ? 'R' : 'r';
    for (let i = 0; i < 4; i++) {
      const dr = ROOK_DIRS[i][0];
      const dc = ROOK_DIRS[i][1];
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const ch = board[nr][nc];
        if (ch) {
          if (ch === rookChar || ch === queenChar) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    return false;
  }

  function isColorInCheck(board, color) {
    const k = findKingRC(board, color);
    if (!k) return false;
    return isSquareAttacked(board, k.r, k.c, oppColor(color));
  }

  function generatePseudoMoves(state, onlyCaptures) {
    const { board, turn, castling, ep } = state;
    const moves = [];
    const opp = oppColor(turn);

    for (let r = 0; r < 8; r++) {
      const row = board[r];
      for (let c = 0; c < 8; c++) {
        const ch = row[c];
        if (!ch || pieceColor(ch) !== turn) continue;
        const t = pieceType(ch);

        if (t === 'p') {
          const dir = turn === 'w' ? -1 : 1;
          const startRow = turn === 'w' ? 6 : 1;
          const promoRow = turn === 'w' ? 0 : 7;
          const nr = r + dir;

          if (inBounds(nr, c)) {
            // Forward 1
            if (!board[nr][c]) {
              if (nr === promoRow) {
                for (let pi = 0; pi < PROMO_TYPES.length; pi++) {
                  moves.push({
                    fr: r, fc: c, tr: nr, tc: c,
                    piece: 'p', color: turn,
                    captured: null, promotion: PROMO_TYPES[pi],
                    flags: 'p'
                  });
                }
              } else if (!onlyCaptures) {
                moves.push({
                  fr: r, fc: c, tr: nr, tc: c,
                  piece: 'p', color: turn,
                  captured: null, promotion: null,
                  flags: 'n'
                });
                // Forward 2
                if (r === startRow) {
                  const nr2 = r + dir * 2;
                  if (!board[nr2][c]) {
                    moves.push({
                      fr: r, fc: c, tr: nr2, tc: c,
                      piece: 'p', color: turn,
                      captured: null, promotion: null,
                      flags: 'b'
                    });
                  }
                }
              }
            }

            // Captures
            for (let dc = -1; dc <= 1; dc += 2) {
              const nc = c + dc;
              if (!inBounds(nr, nc)) continue;
              const target = board[nr][nc];
              if (target && pieceColor(target) === opp) {
                if (nr === promoRow) {
                  for (let pi = 0; pi < PROMO_TYPES.length; pi++) {
                    moves.push({
                      fr: r, fc: c, tr: nr, tc: nc,
                      piece: 'p', color: turn,
                      captured: pieceType(target), promotion: PROMO_TYPES[pi],
                      flags: 'cp'
                    });
                  }
                } else {
                  moves.push({
                    fr: r, fc: c, tr: nr, tc: nc,
                    piece: 'p', color: turn,
                    captured: pieceType(target), promotion: null,
                    flags: 'c'
                  });
                }
              } else if (ep && ep.r === nr && ep.c === nc) {
                moves.push({
                  fr: r, fc: c, tr: nr, tc: nc,
                  piece: 'p', color: turn,
                  captured: 'p', promotion: null,
                  flags: 'e'
                });
              }
            }
          }
        } else if (t === 'n') {
          for (let i = 0; i < 8; i++) {
            const nr = r + KNIGHT_DIRS[i][0];
            const nc = c + KNIGHT_DIRS[i][1];
            if (!inBounds(nr, nc)) continue;
            const target = board[nr][nc];
            if (!target) {
              if (!onlyCaptures) {
                moves.push({
                  fr: r, fc: c, tr: nr, tc: nc,
                  piece: 'n', color: turn, captured: null, promotion: null, flags: 'n'
                });
              }
            } else if (pieceColor(target) === opp) {
              moves.push({
                fr: r, fc: c, tr: nr, tc: nc,
                piece: 'n', color: turn, captured: pieceType(target), promotion: null, flags: 'c'
              });
            }
          }
        } else if (t === 'b' || t === 'r' || t === 'q') {
          const dirs =
            t === 'b' ? BISHOP_DIRS :
            t === 'r' ? ROOK_DIRS :
            KING_DIRS;
          for (let i = 0; i < dirs.length; i++) {
            const dr = dirs[i][0];
            const dc = dirs[i][1];
            let nr = r + dr;
            let nc = c + dc;
            while (inBounds(nr, nc)) {
              const target = board[nr][nc];
              if (!target) {
                if (!onlyCaptures) {
                  moves.push({
                    fr: r, fc: c, tr: nr, tc: nc,
                    piece: t, color: turn, captured: null, promotion: null, flags: 'n'
                  });
                }
              } else {
                if (pieceColor(target) === opp) {
                  moves.push({
                    fr: r, fc: c, tr: nr, tc: nc,
                    piece: t, color: turn, captured: pieceType(target), promotion: null, flags: 'c'
                  });
                }
                break;
              }
              nr += dr;
              nc += dc;
            }
          }
        } else if (t === 'k') {
          for (let i = 0; i < 8; i++) {
            const nr = r + KING_DIRS[i][0];
            const nc = c + KING_DIRS[i][1];
            if (!inBounds(nr, nc)) continue;
            const target = board[nr][nc];
            if (!target) {
              if (!onlyCaptures) {
                moves.push({
                  fr: r, fc: c, tr: nr, tc: nc,
                  piece: 'k', color: turn, captured: null, promotion: null, flags: 'n'
                });
              }
            } else if (pieceColor(target) === opp) {
              moves.push({
                fr: r, fc: c, tr: nr, tc: nc,
                piece: 'k', color: turn, captured: pieceType(target), promotion: null, flags: 'c'
              });
            }
          }

          // Castling
          if (!onlyCaptures) {
            if (turn === 'w' && r === 7 && c === 4) {
              if (
                castling.K &&
                !board[7][5] && !board[7][6] &&
                board[7][7] === 'R' &&
                !isSquareAttacked(board, 7, 4, 'b') &&
                !isSquareAttacked(board, 7, 5, 'b') &&
                !isSquareAttacked(board, 7, 6, 'b')
              ) {
                moves.push({
                  fr: 7, fc: 4, tr: 7, tc: 6,
                  piece: 'k', color: 'w', captured: null, promotion: null, flags: 'k'
                });
              }
              if (
                castling.Q &&
                !board[7][3] && !board[7][2] && !board[7][1] &&
                board[7][0] === 'R' &&
                !isSquareAttacked(board, 7, 4, 'b') &&
                !isSquareAttacked(board, 7, 3, 'b') &&
                !isSquareAttacked(board, 7, 2, 'b')
              ) {
                moves.push({
                  fr: 7, fc: 4, tr: 7, tc: 2,
                  piece: 'k', color: 'w', captured: null, promotion: null, flags: 'q'
                });
              }
            } else if (turn === 'b' && r === 0 && c === 4) {
              if (
                castling.k &&
                !board[0][5] && !board[0][6] &&
                board[0][7] === 'r' &&
                !isSquareAttacked(board, 0, 4, 'w') &&
                !isSquareAttacked(board, 0, 5, 'w') &&
                !isSquareAttacked(board, 0, 6, 'w')
              ) {
                moves.push({
                  fr: 0, fc: 4, tr: 0, tc: 6,
                  piece: 'k', color: 'b', captured: null, promotion: null, flags: 'k'
                });
              }
              if (
                castling.q &&
                !board[0][3] && !board[0][2] && !board[0][1] &&
                board[0][0] === 'r' &&
                !isSquareAttacked(board, 0, 4, 'w') &&
                !isSquareAttacked(board, 0, 3, 'w') &&
                !isSquareAttacked(board, 0, 2, 'w')
              ) {
                moves.push({
                  fr: 0, fc: 4, tr: 0, tc: 2,
                  piece: 'k', color: 'b', captured: null, promotion: null, flags: 'q'
                });
              }
            }
          }
        }
      }
    }

    return moves;
  }

  function applyMoveRaw(state, m) {
    const board = state.board;
    const undo = {
      m,
      movedChar: board[m.fr][m.fc],
      capturedChar: board[m.tr][m.tc],
      epCapturedChar: null,
      epCapturedPos: null,
      castling: cloneCastling(state.castling),
      ep: state.ep ? { r: state.ep.r, c: state.ep.c } : null,
      halfMove: state.halfMove,
      fullMove: state.fullMove,
      turn: state.turn
    };

    // Move piece
    board[m.tr][m.tc] = m.promotion ? makeChar(m.promotion, m.color) : undo.movedChar;
    board[m.fr][m.fc] = null;

    // En passant capture
    if (m.flags === 'e') {
      const capR = m.fr;
      const capC = m.tc;
      undo.epCapturedChar = board[capR][capC];
      undo.epCapturedPos = { r: capR, c: capC };
      board[capR][capC] = null;
    }

    // Castling rook move
    if (m.flags === 'k') {
      board[m.fr][5] = board[m.fr][7];
      board[m.fr][7] = null;
    } else if (m.flags === 'q') {
      board[m.fr][3] = board[m.fr][0];
      board[m.fr][0] = null;
    }

    // Update castling rights
    if (m.piece === 'k') {
      if (m.color === 'w') {
        state.castling.K = false;
        state.castling.Q = false;
      } else {
        state.castling.k = false;
        state.castling.q = false;
      }
    }
    if (m.fr === 7 && m.fc === 0) state.castling.Q = false;
    if (m.fr === 7 && m.fc === 7) state.castling.K = false;
    if (m.fr === 0 && m.fc === 0) state.castling.q = false;
    if (m.fr === 0 && m.fc === 7) state.castling.k = false;
    if (m.tr === 7 && m.tc === 0) state.castling.Q = false;
    if (m.tr === 7 && m.tc === 7) state.castling.K = false;
    if (m.tr === 0 && m.tc === 0) state.castling.q = false;
    if (m.tr === 0 && m.tc === 7) state.castling.k = false;

    // Update en passant target
    if (m.flags === 'b') {
      state.ep = { r: (m.fr + m.tr) / 2, c: m.fc };
    } else {
      state.ep = null;
    }

    // Update clocks
    if (m.piece === 'p' || m.captured) {
      state.halfMove = 0;
    } else {
      state.halfMove++;
    }
    if (state.turn === 'b') {
      state.fullMove++;
    }
    state.turn = oppColor(state.turn);

    return undo;
  }

  function undoMoveRaw(state, undo) {
    const { m } = undo;
    const board = state.board;

    state.turn = undo.turn;
    state.castling = undo.castling;
    state.ep = undo.ep;
    state.halfMove = undo.halfMove;
    state.fullMove = undo.fullMove;

    board[m.fr][m.fc] = undo.movedChar;
    board[m.tr][m.tc] = undo.capturedChar;

    if (m.flags === 'e' && undo.epCapturedPos) {
      board[undo.epCapturedPos.r][undo.epCapturedPos.c] = undo.epCapturedChar;
    }
    if (m.flags === 'k') {
      board[m.fr][7] = board[m.fr][5];
      board[m.fr][5] = null;
    } else if (m.flags === 'q') {
      board[m.fr][0] = board[m.fr][3];
      board[m.fr][3] = null;
    }
  }

  function generateLegalMoves(state, onlyCaptures) {
    const pseudo = generatePseudoMoves(state, onlyCaptures);
    const legal = [];
    const mover = state.turn;
    for (let i = 0; i < pseudo.length; i++) {
      const m = pseudo[i];
      const undo = applyMoveRaw(state, m);
      if (!isColorInCheck(state.board, mover)) {
        legal.push(m);
      }
      undoMoveRaw(state, undo);
    }
    return legal;
  }

  function stateToBoardString(board) {
    const rows = new Array(8);
    for (let r = 0; r < 8; r++) {
      let s = '';
      let empty = 0;
      for (let c = 0; c < 8; c++) {
        const ch = board[r][c];
        if (!ch) {
          empty++;
        } else {
          if (empty) { s += empty; empty = 0; }
          s += ch;
        }
      }
      if (empty) s += empty;
      rows[r] = s;
    }
    return rows.join('/');
  }

  function castlingString(castling) {
    let s = '';
    if (castling.K) s += 'K';
    if (castling.Q) s += 'Q';
    if (castling.k) s += 'k';
    if (castling.q) s += 'q';
    return s || '-';
  }

  function hasLegalEnPassantCapture(state) {
    if (!state.ep) return false;
    const ep = state.ep;
    const turn = state.turn;
    const pawnChar = turn === 'w' ? 'P' : 'p';
    const srcRow = turn === 'w' ? ep.r + 1 : ep.r - 1;
    if (!inBounds(srcRow, 0)) return false;

    for (let dc = -1; dc <= 1; dc += 2) {
      const sc = ep.c + dc;
      if (!inBounds(srcRow, sc)) continue;
      if (state.board[srcRow][sc] !== pawnChar) continue;
      const m = {
        fr: srcRow, fc: sc, tr: ep.r, tc: ep.c,
        piece: 'p', color: turn, captured: 'p', promotion: null, flags: 'e'
      };
      const undo = applyMoveRaw(state, m);
      const ok = !isColorInCheck(state.board, turn);
      undoMoveRaw(state, undo);
      if (ok) return true;
    }
    return false;
  }

  function positionKey(state) {
    const epStr = hasLegalEnPassantCapture(state) ? rcToSq(state.ep.r, state.ep.c) : '-';
    return `${stateToBoardString(state.board)} ${state.turn} ${castlingString(state.castling)} ${epStr}`;
  }

  function parseFen(fen) {
    if (typeof fen !== 'string') throw new Error('Invalid FEN');
    const parts = fen.trim().split(/\s+/);
    if (parts.length < 4) throw new Error('Invalid FEN: missing fields');

    const rows = parts[0].split('/');
    if (rows.length !== 8) throw new Error('Invalid FEN: expected 8 ranks');

    const board = [];
    for (let r = 0; r < 8; r++) {
      const row = [];
      const rowStr = rows[r];
      for (let i = 0; i < rowStr.length; i++) {
        const ch = rowStr[i];
        if (ch >= '1' && ch <= '8') {
          const count = parseInt(ch, 10);
          for (let k = 0; k < count; k++) row.push(null);
        } else if ('pnbrqkPNBRQK'.indexOf(ch) !== -1) {
          row.push(ch);
        } else {
          throw new Error('Invalid FEN piece: ' + ch);
        }
      }
      if (row.length !== 8) throw new Error('Invalid FEN rank width');
      board.push(row);
    }

    const turn = parts[1];
    if (turn !== 'w' && turn !== 'b') throw new Error('Invalid FEN turn');

    const cStr = parts[2];
    const castling = {
      K: cStr.indexOf('K') !== -1,
      Q: cStr.indexOf('Q') !== -1,
      k: cStr.indexOf('k') !== -1,
      q: cStr.indexOf('q') !== -1
    };

    const epStr = parts[3];
    const ep = epStr === '-' ? null : sqToRC(epStr);
    const halfMove = parts[4] ? parseInt(parts[4], 10) || 0 : 0;
    const fullMove = parts[5] ? parseInt(parts[5], 10) || 1 : 1;

    return { board, turn, castling, ep, halfMove, fullMove };
  }

  /* --------------------------------------------------------------------------
   * Chess class (public rules API)
   * -------------------------------------------------------------------------- */

  class Chess {
    constructor(fen) {
      this.load(fen || START_FEN);
    }

    reset() {
      this.load(START_FEN);
    }

    load(fen) {
      const parsed = parseFen(fen);
      this._state = parsed;
      this._startFen = this.fen();
      this._undoStack = [];
      this._history = [];
      this._posCounts = Object.create(null);
      this._posKeys = [];
      const key = positionKey(this._state);
      this._posCounts[key] = 1;
      this._posKeys.push(key);
      return true;
    }

    fen() {
      const s = this._state;
      const epStr = s.ep ? rcToSq(s.ep.r, s.ep.c) : '-';
      return `${stateToBoardString(s.board)} ${s.turn} ${castlingString(s.castling)} ${epStr} ${s.halfMove} ${s.fullMove}`;
    }

    turn() {
      return this._state.turn;
    }

    get(sq) {
      const rc = sqToRC(sq);
      if (!rc) return null;
      const ch = this._state.board[rc.r][rc.c];
      if (!ch) return null;
      return { type: pieceType(ch), color: pieceColor(ch) };
    }

    board() {
      const out = new Array(8);
      for (let r = 0; r < 8; r++) {
        const row = new Array(8);
        for (let c = 0; c < 8; c++) {
          const ch = this._state.board[r][c];
          row[c] = ch
            ? { square: rcToSq(r, c), type: pieceType(ch), color: pieceColor(ch) }
            : null;
        }
        out[r] = row;
      }
      return out;
    }

    findKing(color) {
      const k = findKingRC(this._state.board, color || this._state.turn);
      return k ? rcToSq(k.r, k.c) : null;
    }

    inCheck() {
      return isColorInCheck(this._state.board, this._state.turn);
    }

    in_check() {
      return this.inCheck();
    }

    _buildSan(rawMove, allLegal) {
      if (rawMove.flags === 'k') return 'O-O';
      if (rawMove.flags === 'q') return 'O-O-O';

      let san = '';
      if (rawMove.piece !== 'p') {
        san += rawMove.piece.toUpperCase();
        // Disambiguation
        let ambiguous = false;
        let sameFile = false;
        let sameRank = false;
        for (let i = 0; i < allLegal.length; i++) {
          const o = allLegal[i];
          if (
            o.piece === rawMove.piece &&
            o.tr === rawMove.tr &&
            o.tc === rawMove.tc &&
            (o.fr !== rawMove.fr || o.fc !== rawMove.fc)
          ) {
            ambiguous = true;
            if (o.fc === rawMove.fc) sameFile = true;
            if (o.fr === rawMove.fr) sameRank = true;
          }
        }
        if (ambiguous) {
          if (!sameFile) {
            san += FILES[rawMove.fc];
          } else if (!sameRank) {
            san += RANKS[rawMove.fr];
          } else {
            san += FILES[rawMove.fc] + RANKS[rawMove.fr];
          }
        }
      } else if (rawMove.captured) {
        san += FILES[rawMove.fc];
      }

      if (rawMove.captured) san += 'x';
      san += rcToSq(rawMove.tr, rawMove.tc);
      if (rawMove.promotion) san += '=' + rawMove.promotion.toUpperCase();

      return san;
    }

    _formatMove(rawMove, allLegal) {
      let san = this._buildSan(rawMove, allLegal);

      const undo = applyMoveRaw(this._state, rawMove);
      const givesCheck = isColorInCheck(this._state.board, this._state.turn);
      if (givesCheck) {
        const replies = generateLegalMoves(this._state, false);
        san += replies.length === 0 ? '#' : '+';
      }
      undoMoveRaw(this._state, undo);

      const obj = {
        color: rawMove.color,
        from: rcToSq(rawMove.fr, rawMove.fc),
        to: rcToSq(rawMove.tr, rawMove.tc),
        piece: rawMove.piece,
        flags: rawMove.flags,
        san
      };
      if (rawMove.captured) obj.captured = rawMove.captured;
      if (rawMove.promotion) obj.promotion = rawMove.promotion;
      return obj;
    }

    moves(options) {
      const opts = options || {};
      const allLegal = generateLegalMoves(this._state, false);
      let filtered = allLegal;

      if (opts.square) {
        const rc = sqToRC(opts.square);
        if (!rc) return [];
        filtered = allLegal.filter(m => m.fr === rc.r && m.fc === rc.c);
      }

      if (opts.verbose) {
        return filtered.map(m => this._formatMove(m, allLegal));
      }
      return filtered.map(m => this._formatMove(m, allLegal).san);
    }

    move(input) {
      const allLegal = generateLegalMoves(this._state, false);
      let chosen = null;

      if (typeof input === 'string') {
        const clean = input.replace(/[+#!?]/g, '').trim();
        for (let i = 0; i < allLegal.length; i++) {
          const san = this._buildSan(allLegal[i], allLegal);
          if (san === clean || san.replace(/x/g, '') === clean.replace(/x/g, '')) {
            chosen = allLegal[i];
            break;
          }
        }
        // Fallback: coordinate notation like e2e4 or e7e8q
        if (!chosen && clean.length >= 4 && clean.length <= 5) {
          const from = sqToRC(clean.slice(0, 2));
          const to = sqToRC(clean.slice(2, 4));
          const promo = clean.length === 5 ? clean[4].toLowerCase() : null;
          if (from && to) {
            chosen = allLegal.find(m =>
              m.fr === from.r && m.fc === from.c &&
              m.tr === to.r && m.tc === to.c &&
              (!promo || m.promotion === promo)
            ) || null;
          }
        }
      } else if (input && typeof input === 'object') {
        const from = sqToRC(input.from);
        const to = sqToRC(input.to);
        if (!from || !to) return null;
        const promo = input.promotion ? String(input.promotion).toLowerCase() : null;
        const candidates = allLegal.filter(m =>
          m.fr === from.r && m.fc === from.c && m.tr === to.r && m.tc === to.c
        );
        if (candidates.length === 1) {
          chosen = candidates[0];
        } else if (candidates.length > 1) {
          chosen = candidates.find(m => m.promotion === (promo || 'q')) || candidates[0];
        }
      }

      if (!chosen) return null;

      const formatted = this._formatMove(chosen, allLegal);
      const undo = applyMoveRaw(this._state, chosen);
      this._undoStack.push(undo);
      this._history.push(formatted);

      const key = positionKey(this._state);
      this._posCounts[key] = (this._posCounts[key] || 0) + 1;
      this._posKeys.push(key);

      return formatted;
    }

    undo() {
      if (this._undoStack.length === 0) return null;
      const key = this._posKeys.pop();
      this._posCounts[key]--;
      if (this._posCounts[key] <= 0) delete this._posCounts[key];

      const undo = this._undoStack.pop();
      undoMoveRaw(this._state, undo);
      return this._history.pop();
    }

    isCheckmate() {
      return this.inCheck() && generateLegalMoves(this._state, false).length === 0;
    }

    isStalemate() {
      return !this.inCheck() && generateLegalMoves(this._state, false).length === 0;
    }

    isFiftyMoveRule() {
      return this._state.halfMove >= 100;
    }

    isThreefoldRepetition() {
      const key = this._posKeys[this._posKeys.length - 1];
      return (this._posCounts[key] || 0) >= 3;
    }

    isInsufficientMaterial() {
      const pieces = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const ch = this._state.board[r][c];
          if (!ch) continue;
          const t = pieceType(ch);
          if (t === 'k') continue;
          pieces.push({ t, color: pieceColor(ch), sqColor: (r + c) % 2 });
        }
      }

      if (pieces.length === 0) return true;
      if (pieces.length === 1 && (pieces[0].t === 'b' || pieces[0].t === 'n')) return true;
      if (
        pieces.length === 2 &&
        pieces[0].t === 'b' &&
        pieces[1].t === 'b' &&
        pieces[0].color !== pieces[1].color &&
        pieces[0].sqColor === pieces[1].sqColor
      ) {
        return true;
      }
      return false;
    }

    isDraw() {
      return (
        this.isStalemate() ||
        this.isFiftyMoveRule() ||
        this.isThreefoldRepetition() ||
        this.isInsufficientMaterial()
      );
    }

    isGameOver() {
      return this.isCheckmate() || this.isDraw();
    }

    history(options) {
      if (options && options.verbose) {
        return this._history.map(h => Object.assign({}, h));
      }
      return this._history.map(h => h.san);
    }

    getCapturedPieces() {
      const capturedByWhite = [];
      const capturedByBlack = [];
      for (let i = 0; i < this._history.length; i++) {
        const h = this._history[i];
        if (h.captured) {
          if (h.color === 'w') capturedByWhite.push(h.captured);
          else capturedByBlack.push(h.captured);
        }
      }
      const order = { q: 0, r: 1, b: 2, n: 3, p: 4 };
      capturedByWhite.sort((a, b) => order[a] - order[b]);
      capturedByBlack.sort((a, b) => order[a] - order[b]);

      const vals = { p: 1, n: 3, b: 3, r: 5, q: 9 };
      let matW = 0;
      let matB = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const ch = this._state.board[r][c];
          if (!ch) continue;
          const v = vals[pieceType(ch)] || 0;
          if (pieceColor(ch) === 'w') matW += v;
          else matB += v;
        }
      }

      return {
        byWhite: capturedByWhite,
        byBlack: capturedByBlack,
        advantage: matW - matB
      };
    }

    pgn(headers) {
      const lines = [];
      const meta = Object.assign({
        Event: 'Casual Game',
        Site: 'Local Browser',
        Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
        White: 'White',
        Black: 'Black',
        Result: '*'
      }, headers || {});

      if (meta.Result === '*') {
        if (this.isCheckmate()) {
          meta.Result = this.turn() === 'w' ? '0-1' : '1-0';
        } else if (this.isDraw()) {
          meta.Result = '1/2-1/2';
        }
      }

      if (this._startFen !== START_FEN) {
        meta.SetUp = '1';
        meta.FEN = this._startFen;
      }

      Object.keys(meta).forEach(k => {
        lines.push(`[${k} "${meta[k]}"]`);
      });

      const moves = [];
      const startTurn = parseFen(this._startFen).turn;
      let moveNum = parseFen(this._startFen).fullMove;
      for (let i = 0; i < this._history.length; i++) {
        const h = this._history[i];
        if (h.color === 'w') {
          moves.push(`${moveNum}. ${h.san}`);
        } else if (i === 0 && startTurn === 'b') {
          moves.push(`${moveNum}... ${h.san}`);
          moveNum++;
        } else {
          moves.push(h.san);
          moveNum++;
        }
      }
      moves.push(meta.Result);

      lines.push('');
      lines.push(moves.join(' '));
      return lines.join('\n');
    }

    perft(depth) {
      if (depth === 0) return 1;
      const legal = generateLegalMoves(this._state, false);
      if (depth === 1) return legal.length;
      let nodes = 0;
      for (let i = 0; i < legal.length; i++) {
        const undo = applyMoveRaw(this._state, legal[i]);
        nodes += this.perft(depth - 1);
        undoMoveRaw(this._state, undo);
      }
      return nodes;
    }
  }

  /* --------------------------------------------------------------------------
   * Built-in Chess AI (Alpha-Beta + Quiescence + Tapered PST + ELO Scaling)
   * -------------------------------------------------------------------------- */

  const MAT_VALUE = {
    p: 100,
    n: 320,
    b: 330,
    r: 500,
    q: 900,
    k: 20000
  };

  // Piece-square tables from White's perspective (r=0 is rank 8, r=7 is rank 1)
  const PST_P = [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 27, 27, 10,  5,  5,
     0,  0,  0, 24, 24,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-22,-22, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0
  ];

  const PST_N = [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50
  ];

  const PST_B = [
    -20,-10,-10,-10,-10,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5, 10, 10,  5,  0,-10,
    -10,  5,  5, 10, 10,  5,  5,-10,
    -10,  0, 10, 10, 10, 10,  0,-10,
    -10, 10, 10, 10, 10, 10, 10,-10,
    -10,  5,  0,  0,  0,  0,  5,-10,
    -20,-10,-10,-10,-10,-10,-10,-20
  ];

  const PST_R = [
     0,  0,  0,  0,  0,  0,  0,  0,
     5, 10, 10, 10, 10, 10, 10,  5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
     0,  0,  0,  5,  5,  0,  0,  0
  ];

  const PST_Q = [
    -20,-10,-10, -5, -5,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5,  5,  5,  5,  0,-10,
     -5,  0,  5,  5,  5,  5,  0, -5,
      0,  0,  5,  5,  5,  5,  0, -5,
    -10,  5,  5,  5,  5,  5,  0,-10,
    -10,  0,  5,  0,  0,  0,  0,-10,
    -20,-10,-10, -5, -5,-10,-10,-20
  ];

  const PST_K_MG = [
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -20,-30,-30,-40,-40,-30,-30,-20,
    -10,-20,-20,-20,-20,-20,-20,-10,
     20, 20,  0,  0,  0,  0, 20, 20,
     20, 30, 10,  0,  0, 10, 30, 20
  ];

  const PST_K_EG = [
    -50,-40,-30,-20,-20,-30,-40,-50,
    -30,-20,-10,  0,  0,-10,-20,-30,
    -30,-10, 20, 30, 30, 20,-10,-30,
    -30,-10, 30, 40, 40, 30,-10,-30,
    -30,-10, 30, 40, 40, 30,-10,-30,
    -30,-10, 20, 30, 30, 20,-10,-30,
    -30,-30,  0,  0,  0,  0,-30,-30,
    -50,-30,-30,-30,-30,-30,-30,-50
  ];

  const PST_MAP = {
    p: PST_P,
    n: PST_N,
    b: PST_B,
    r: PST_R,
    q: PST_Q
  };

  function evaluateBoard(state) {
    const board = state.board;
    let score = 0;
    let wBishops = 0;
    let bBishops = 0;
    let nonPawnMaterial = 0;
    let wkR = 7, wkC = 4, bkR = 0, bkC = 4;

    for (let r = 0; r < 8; r++) {
      const row = board[r];
      for (let c = 0; c < 8; c++) {
        const ch = row[c];
        if (!ch) continue;
        const t = pieceType(ch);
        const isW = pieceColor(ch) === 'w';
        const idx = isW ? r * 8 + c : (7 - r) * 8 + c;

        if (t === 'k') {
          if (isW) { wkR = r; wkC = c; }
          else { bkR = r; bkC = c; }
          continue;
        }

        if (t === 'b') {
          if (isW) wBishops++; else bBishops++;
        }
        if (t !== 'p') {
          nonPawnMaterial += MAT_VALUE[t];
        }

        const val = MAT_VALUE[t] + PST_MAP[t][idx];
        score += isW ? val : -val;
      }
    }

    // Tapered king PST based on remaining non-pawn material
    const egWeight = nonPawnMaterial < 2600 ? 1 - nonPawnMaterial / 2600 : 0;
    const mgWeight = 1 - egWeight;

    const wkIdx = wkR * 8 + wkC;
    const bkIdx = (7 - bkR) * 8 + bkC;
    score += PST_K_MG[wkIdx] * mgWeight + PST_K_EG[wkIdx] * egWeight;
    score -= PST_K_MG[bkIdx] * mgWeight + PST_K_EG[bkIdx] * egWeight;

    // Bishop pair bonus
    if (wBishops >= 2) score += 30;
    if (bBishops >= 2) score -= 30;

    return state.turn === 'w' ? score : -score;
  }

  function moveKey(m) {
    return (m.fr << 9) | (m.fc << 6) | (m.tr << 3) | m.tc;
  }

  function scoreMove(m, killerA, killerB, prevBestKey) {
    const mk = moveKey(m);
    if (prevBestKey && mk === prevBestKey) return 1000000;
    let s = 0;
    if (m.captured) {
      s += 100000 + MAT_VALUE[m.captured] * 10 - MAT_VALUE[m.piece];
    }
    if (m.promotion) {
      s += 90000 + MAT_VALUE[m.promotion];
    }
    if (m.flags === 'k' || m.flags === 'q') {
      s += 1200;
    }
    if (mk === killerA) s += 8000;
    else if (mk === killerB) s += 7000;
    // Slight center bias for quiet moves
    const centerDist = Math.abs(m.tr - 3.5) + Math.abs(m.tc - 3.5);
    s += (7 - centerDist) * 2;
    return s;
  }

  function orderMoves(moves, killerA, killerB, prevBestKey) {
    const scored = new Array(moves.length);
    for (let i = 0; i < moves.length; i++) {
      scored[i] = { m: moves[i], s: scoreMove(moves[i], killerA, killerB, prevBestKey) };
    }
    scored.sort((a, b) => b.s - a.s);
    for (let i = 0; i < moves.length; i++) {
      moves[i] = scored[i].m;
    }
  }

  class ChessAI {
    constructor() {
      this._deadline = 0;
      this._aborted = false;
      this._nodes = 0;
      this._killers = [];
      this._seenCounts = Object.create(null);
    }

    _quiesce(state, alpha, beta, qDepth) {
      this._nodes++;
      if ((this._nodes & 1023) === 0 && Date.now() >= this._deadline) {
        this._aborted = true;
        return 0;
      }

      const inCheck = isColorInCheck(state.board, state.turn);
      if (!inCheck) {
        const standPat = evaluateBoard(state);
        if (standPat >= beta) return beta;
        if (standPat > alpha) alpha = standPat;
        if (qDepth <= 0) return alpha;
      } else if (qDepth <= -2) {
        return evaluateBoard(state);
      }

      const moves = generateLegalMoves(state, !inCheck);
      if (inCheck && moves.length === 0) {
        return -50000 - qDepth;
      }
      orderMoves(moves, 0, 0, 0);

      for (let i = 0; i < moves.length; i++) {
        const undo = applyMoveRaw(state, moves[i]);
        const score = -this._quiesce(state, -beta, -alpha, qDepth - 1);
        undoMoveRaw(state, undo);
        if (this._aborted) return 0;
        if (score >= beta) return beta;
        if (score > alpha) alpha = score;
      }
      return alpha;
    }

    _negamax(state, depth, alpha, beta, ply) {
      this._nodes++;
      if ((this._nodes & 1023) === 0 && Date.now() >= this._deadline) {
        this._aborted = true;
        return 0;
      }

      // Draw by 50-move rule
      if (state.halfMove >= 100) return 0;

      // Repetition avoidance in search
      if (ply > 0) {
        const k = positionKey(state);
        if ((this._seenCounts[k] || 0) >= 2) return 0;
      }

      if (depth <= 0) {
        return this._quiesce(state, alpha, beta, 4);
      }

      const moves = generateLegalMoves(state, false);
      if (moves.length === 0) {
        if (isColorInCheck(state.board, state.turn)) {
          return -50000 + ply;
        }
        return 0;
      }

      const killers = this._killers[ply] || [0, 0];
      orderMoves(moves, killers[0], killers[1], 0);

      let best = -Infinity;
      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        const undo = applyMoveRaw(state, m);
        const k = positionKey(state);
        this._seenCounts[k] = (this._seenCounts[k] || 0) + 1;

        const score = -this._negamax(state, depth - 1, -beta, -alpha, ply + 1);

        this._seenCounts[k]--;
        if (this._seenCounts[k] <= 0) delete this._seenCounts[k];
        undoMoveRaw(state, undo);

        if (this._aborted) return 0;
        if (score > best) best = score;
        if (score > alpha) alpha = score;
        if (alpha >= beta) {
          if (!m.captured && !m.promotion) {
            const mk = moveKey(m);
            if (!this._killers[ply]) this._killers[ply] = [0, 0];
            if (this._killers[ply][0] !== mk) {
              this._killers[ply][1] = this._killers[ply][0];
              this._killers[ply][0] = mk;
            }
          }
          break;
        }
      }
      return best;
    }

    findBestMove(chess, elo, maxTimeMs) {
      const targetElo = Math.max(800, Math.min(2500, elo || 1200));
      const budget = maxTimeMs || 650;

      // Map ELO to max search depth & inaccuracy band
      let maxDepth = 2;
      let noiseCp = 0;
      let topPool = 1;

      if (targetElo < 950) {
        maxDepth = 1;
        noiseCp = 260;
        topPool = 5;
      } else if (targetElo < 1150) {
        maxDepth = 2;
        noiseCp = 160;
        topPool = 4;
      } else if (targetElo < 1350) {
        maxDepth = 2;
        noiseCp = 85;
        topPool = 3;
      } else if (targetElo < 1600) {
        maxDepth = 3;
        noiseCp = 40;
        topPool = 2;
      } else if (targetElo < 1900) {
        maxDepth = 3;
        noiseCp = 15;
        topPool = 1;
      } else {
        maxDepth = 4;
        noiseCp = 0;
        topPool = 1;
      }

      const rootState = {
        board: cloneBoard(chess._state.board),
        turn: chess._state.turn,
        castling: cloneCastling(chess._state.castling),
        ep: chess._state.ep ? { r: chess._state.ep.r, c: chess._state.ep.c } : null,
        halfMove: chess._state.halfMove,
        fullMove: chess._state.fullMove
      };

      const legal = generateLegalMoves(rootState, false);
      if (legal.length === 0) return null;
      if (legal.length === 1) {
        const m = legal[0];
        return {
          from: rcToSq(m.fr, m.fc),
          to: rcToSq(m.tr, m.tc),
          promotion: m.promotion || 'q'
        };
      }

      this._deadline = Date.now() + budget;
      this._aborted = false;
      this._nodes = 0;
      this._killers = [];
      this._seenCounts = Object.assign(Object.create(null), chess._posCounts);

      let scoredMoves = legal.map(m => ({ m, score: 0 }));
      let prevBestKey = 0;

      for (let d = 1; d <= maxDepth; d++) {
        orderMoves(legal, 0, 0, prevBestKey);
        const current = [];
        let completed = true;

        for (let i = 0; i < legal.length; i++) {
          const m = legal[i];
          const undo = applyMoveRaw(rootState, m);
          const k = positionKey(rootState);
          this._seenCounts[k] = (this._seenCounts[k] || 0) + 1;

          const score = -this._negamax(rootState, d - 1, -Infinity, Infinity, 1);

          this._seenCounts[k]--;
          if (this._seenCounts[k] <= 0) delete this._seenCounts[k];
          undoMoveRaw(rootState, undo);

          if (this._aborted) {
            completed = false;
            break;
          }
          current.push({ m, score });
        }

        if (completed && current.length > 0) {
          current.sort((a, b) => b.score - a.score);
          scoredMoves = current;
          prevBestKey = moveKey(current[0].m);
          // Early stop on forced mate
          if (current[0].score > 49000) break;
        } else {
          break;
        }
      }

      // Apply ELO-scaled move selection
      let pick = scoredMoves[0].m;
      if (noiseCp > 0 && scoredMoves.length > 1) {
        const bestScore = scoredMoves[0].score;
        // Avoid throwing away a forced mate or hanging the queen unnecessarily at medium ELO
        const candidates = scoredMoves.slice(0, Math.min(topPool, scoredMoves.length)).filter(
          item => bestScore - item.score <= noiseCp * 1.4
        );
        if (candidates.length > 1) {
          const jittered = candidates.map(item => ({
            m: item.m,
            val: item.score + (Math.random() - 0.5) * noiseCp
          }));
          jittered.sort((a, b) => b.val - a.val);
          pick = jittered[0].m;
        }
      }

      return {
        from: rcToSq(pick.fr, pick.fc),
        to: rcToSq(pick.tr, pick.tc),
        promotion: pick.promotion || 'q',
        score: scoredMoves[0].score,
        nodes: this._nodes
      };
    }
  }

  // Export for browser & Node.js
  root.Chess = Chess;
  root.ChessAI = ChessAI;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Chess, ChessAI };
  }
})(typeof window !== 'undefined' ? window : globalThis);
