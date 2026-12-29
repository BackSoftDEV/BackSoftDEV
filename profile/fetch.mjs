import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(await fs.readFile(path.join(__dirname, 'config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('GITHUB_TOKEN not set — skipping live fetch (render.mjs will use sample data).');
  process.exit(0);
}

const query = `
query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    pullRequests { totalCount }
    issues { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node { name color }
          }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': 'backsoftdev-profile-fetch',
  },
  body: JSON.stringify({ query, variables: { login: config.username } }),
});

if (!res.ok) {
  throw new Error(`GitHub GraphQL error: ${res.status} ${await res.text()}`);
}

const json = await res.json();
if (json.errors) {
  throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
}

const user = json.data.user;
const calendar = user.contributionsCollection.contributionCalendar;
const days = calendar.weeks.flatMap((w) => w.contributionDays);

const levelMap = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

let longest = { count: 0, start: '', end: '' };
let run = { count: 0, start: '', end: '' };

for (const d of days) {
  if (d.contributionCount > 0) {
    if (run.count === 0) run.start = d.date;
    run.count += 1;
    run.end = d.date;
    if (run.count > longest.count) longest = { ...run };
  } else {
    run = { count: 0, start: '', end: '' };
  }
}

let current = { count: 0, start: '', end: '' };
const reversed = [...days].reverse();
const startIdx = reversed[0]?.contributionCount === 0 ? 1 : 0;
for (let i = startIdx; i < reversed.length; i++) {
  const d = reversed[i];
  if (d.contributionCount > 0) {
    if (current.count === 0) current.end = d.date;
    current.count += 1;
    current.start = d.date;
  } else {
    break;
  }
}

const langTotals = new Map();
let stars = 0;
for (const repo of user.repositories.nodes) {
  stars += repo.stargazerCount;
  for (const edge of repo.languages.edges) {
    const prev = langTotals.get(edge.node.name) || { name: edge.node.name, size: 0 };
    prev.size += edge.size;
    langTotals.set(edge.node.name, prev);
  }
}

const totalLangSize = [...langTotals.values()].reduce((a, b) => a + b.size, 0) || 1;
const languages = [...langTotals.values()]
  .sort((a, b) => b.size - a.size)
  .map((l) => ({ name: l.name, size: l.size, pct: (l.size / totalLangSize) * 100 }));

const out = {
  fetchedAt: new Date().toISOString(),
  isSample: false,
  stats: {
    commits: user.contributionsCollection.totalCommitContributions + user.contributionsCollection.restrictedContributionsCount,
    prs: user.pullRequests.totalCount,
    issues: user.issues.totalCount,
    stars,
    repos: user.repositories.totalCount,
    followers: user.followers.totalCount,
  },
  languages,
  streak: {
    total: calendar.totalContributions,
    current,
    longest,
    weeks: calendar.weeks.map((w) =>
      w.contributionDays.map((d) => ({
        date: d.date,
        count: d.contributionCount,
        level: levelMap[d.contributionLevel] ?? 0,
      }))
    ),
  },
};

const dataDir = path.join(__dirname, 'data');
await fs.mkdir(dataDir, { recursive: true });
await fs.writeFile(path.join(dataDir, 'github.json'), JSON.stringify(out, null, 2));
console.log(`Saved GitHub data for ${config.username} to profile/data/github.json`);
