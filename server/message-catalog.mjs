import editions from '../content/follower-editions.json' with { type: 'json' };
import quotes from '../content/quotes.json' with { type: 'json' };

const series = Object.entries(editions);
export const editorialPillars = new Map();
export const messages = [];

// Alternate series and standalone notes so consecutive slots have different subjects.
const rounds = Math.max(...series.map(([, rows]) => rows.length));
for (let index = 0; index < rounds; index++) {
  for (const [pillar, rows] of series) {
    if (!rows[index]) continue;
    const message = rows[index].join(' ');
    editorialPillars.set(message, pillar);
    messages.push(message);
  }
  const start = Math.floor(index * quotes.length / rounds);
  const end = Math.floor((index + 1) * quotes.length / rounds);
  messages.push(...quotes.slice(start, end));
}
