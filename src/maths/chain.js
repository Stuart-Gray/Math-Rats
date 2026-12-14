/* What was done to x, in order, for each puzzle type: the "machine" view of an equation.
   The basement's Rat-o-matic runs it forwards, then backwards to undo (shoes before socks).
   Pure, no DOM. `npm test` checks that running the chain on x always gives c. */

/* Forward operations for a problem, e.g. 3x + 4 = 19 gives [{op:'×',n:3},{op:'+',n:4}].
   Variables on both sides has no single chain, so it returns null. */
export function opChain(p) {
  const { a, b, d } = p;
  switch (p.type) {
    case 'p1': return [{ op: '+', n: b }];
    case 'm1': return [{ op: '−', n: b }];
    case 't1': return [{ op: '×', n: a }];
    case 'd1': return [{ op: '÷', n: a }];
    case 'axpb': return [{ op: '×', n: a }, { op: '+', n: b }];
    case 'axmb': return [{ op: '×', n: a }, { op: '−', n: b }];
    case 'xdpb': return [{ op: '÷', n: a }, { op: '+', n: b }];
    case 'xdmb': return [{ op: '÷', n: a }, { op: '−', n: b }];
    case 'apar': return [{ op: '+', n: b }, { op: '×', n: a }];
    case 'apd': return [{ op: '+', n: b }, { op: '×', n: a }, { op: '+', n: d }];
    case 'apm': return [{ op: '+', n: b }, { op: '×', n: a }, { op: '−', n: d }];
    default: return null;
  }
}
const INV = { '+': '−', '−': '+', '×': '÷', '÷': '×' };
export const apply = (v, { op, n }) => op === '+' ? v + n : op === '−' ? v - n : op === '×' ? v * n : v / n;
/* The undo chain: opposite operations in reverse order. */
export const undoChain = chain => chain.slice().reverse().map(s => ({ op: INV[s.op], n: s.n }));
/* Every value along the way, starting from v: [v, after op 1, after op 2, ...]. */
export function runChain(v, chain) { const out = [v]; chain.forEach(s => out.push(v = apply(v, s))); return out; }
