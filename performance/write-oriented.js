import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL;
if (!BASE_URL) {
  throw new Error(
    'BASE_URL is required, e.g. -e BASE_URL=<api-base-url>/api/v1'
  );
}
const ADMIN_TOKEN = __ENV.ADMIN_TOKEN;

const createDuration = new Trend('create_duration');
const updateDuration = new Trend('update_duration');

const createFailures = new Rate('create_failures');
const updateFailures = new Rate('update_failures');

export const options = {
  vus: 3,
  duration: '30s',

  thresholds: {
    http_req_duration: ['p(95)<2000'],
    http_req_failed: ['rate<0.05'],
    checks: ['rate>0.95'],
    create_failures: ['rate<0.05'],
    update_failures: ['rate<0.05'],
  },
};

function requestParams() {
  return {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ADMIN_TOKEN}`,
    },
  };
}

export function setup() {
  if (!ADMIN_TOKEN) {
    throw new Error('ADMIN_TOKEN is required');
  }
}

export default function () {
  const uniqueName = `PERF_TEST_${Date.now()}_${__VU}_${__ITER}`;

  const payload = {
    currentName: uniqueName,
    englishName: 'Performance Test',
    governorate: 'Nablus',
    municipality: 'Performance Testing',
  };

  // 1. Create village
  const createResponse = http.post(
    `${BASE_URL}/villages`,
    JSON.stringify(payload),
    requestParams()
  );

  createDuration.add(createResponse.timings.duration);

  const createOK = createResponse.status === 201;
  createFailures.add(!createOK);

  check(createResponse, {
    'Create village returns 201': (r) => r.status === 201,
  });

  if (!createOK) {
    sleep(1);
    return;
  }

  const villageId = createResponse.json('id');

  if (!villageId) {
    console.error('Village ID was not returned');
    return;
  }

  // 2. Update village
  const updatedPayload = {
    ...payload,
    currentName: `PERF_UPDATED_${uniqueName}`,
  };

  const updateResponse = http.put(
    `${BASE_URL}/villages/${villageId}`,
    JSON.stringify(updatedPayload),
    requestParams()
  );

  updateDuration.add(updateResponse.timings.duration);

  const updateOK = updateResponse.status === 200;
  updateFailures.add(!updateOK);

  check(updateResponse, {
    'Update village returns 200': (r) => r.status === 200,
  });

  // 3. Cleanup test village
  const deleteResponse = http.del(
    `${BASE_URL}/villages/${villageId}`,
    null,
    requestParams()
  );

  check(deleteResponse, {
    'Cleanup returns 200': (r) => r.status === 200,
  });

  sleep(1);
}