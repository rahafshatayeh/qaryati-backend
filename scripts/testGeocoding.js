require('dotenv').config();
const { geocodingService } = require('../services/geocoding');

const queries = ['Beita', 'بيتا', 'Sebastia', 'سبسطية', 'Nablus'];

const run = async () => {
  for (const q of queries) {
    const start = Date.now();
    const result = await geocodingService.geocode(q);
    console.log(`\n"${q}" (${Date.now() - start}ms)`);
    console.log(result);
  }

  // اختبار الـ cache: لازم يطلع أسرع بكثير ومعه cached: true
  const start = Date.now();
  const again = await geocodingService.geocode('Nablus');
  console.log(`\nنفس "Nablus" مرة ثانية (${Date.now() - start}ms)`);
  console.log(again);
};

run().catch((err) => console.error('Unexpected error:', err));
