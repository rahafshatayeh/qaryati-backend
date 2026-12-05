import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL;
if (!BASE_URL) {
  throw new Error(
    'BASE_URL is required, e.g. -e BASE_URL=<api-base-url>/api/v1'
  );
}
const TERMS = [
  'دير',
  'بيت',
  'كفر',
  'عين',
  'خربة',
  'جبل',
  'Village 1',
  'Village 99',
];
const GOVS = ['Nablus', 'Ramallah', 'Hebron', 'Jenin'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export const options = {
  stages: [
    { duration: '30s', target: 5 },
    { duration: '1m', target: 10 },
    { duration: '30s', target: 20 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{name:search}': ['p(95)<2000'],
    'http_req_duration{name:list}': ['p(95)<2000'],
    'http_req_duration{name:details}': ['p(95)<2000'],
  },
};

// Fail fast if the DB is empty or the rate limiter is still on.
export function setup() {
  const r = http.get(`${BASE_URL}/villages?limit=1`);
  const total = r.status === 200 ? r.json('total') : 0;
  if (!total || total < 1000) {
    throw new Error(
      `Need seeded data (>=1000 villages). status=${r.status} total=${total}`
    );
  }
}

export default function () {
  const roll = Math.random();
  let res;
  if (roll < 0.5) {
    res = http.get(
      `${BASE_URL}/villages?page=1&limit=50&search=${encodeURIComponent(pick(TERMS))}`,
      { tags: { name: 'search' } }
    );
  } else if (roll < 0.75) {
    res = http.get(
      `${BASE_URL}/villages?page=${1 + Math.floor(Math.random() * 20)}&limit=50&governorate=${pick(GOVS)}`,
      { tags: { name: 'list' } }
    );
  } else {
    const id = 1 + Math.floor(Math.random() * 10000);
    res = http.get(`${BASE_URL}/villages/${id}`, { tags: { name: 'details' } });
  }
  check(res, {
    'status 200': (r) => r.status === 200,
    'not rate limited': (r) => r.status !== 429,
  });
  sleep(Number(__ENV.SLEEP ?? 1));
}