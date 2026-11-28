const {
  createPopulationSchema,
  updatePopulationSchema,
  populationRecordRequestSchema,
  populationHistoryQuerySchema,
  populationVillageParamsSchema,
  populationRecordParamsSchema,
} = require('../../utils/populationValidation');

const validRecord = (overrides = {}) => ({
  population: 500,
  referenceDate: '1997-12-01',
  source: 'PCBS census',
  ...overrides,
});

const fieldsOf = (result) => result.error.issues.map((i) => i.path.join('.'));

describe('populationValidation: createPopulationSchema', () => {
  it('accepts a valid record and defaults datePrecision to "day"', () => {
    const result = createPopulationSchema.safeParse(validRecord());

    expect(result.success).toBe(true);
    expect(result.data.datePrecision).toBe('day');
  });

  it('accepts the optional fields', () => {
    const result = createPopulationSchema.safeParse(
      validRecord({
        datePrecision: 'year',
        sourceReference: 'Table 4, page 12',
        notes: 'Estimate',
      })
    );

    expect(result.success).toBe(true);
  });

  it('trims the source', () => {
    const result = createPopulationSchema.safeParse(
      validRecord({ source: '  PCBS census  ' })
    );

    expect(result.data.source).toBe('PCBS census');
  });

  describe('population value', () => {
    it.each([0, 1, 1000000])('accepts %s', (value) => {
      const result = createPopulationSchema.safeParse(
        validRecord({ population: value })
      );
      expect(result.success).toBe(true);
    });

    it.each([
      ['negative', -1],
      ['above 1,000,000', 1000001],
      ['a decimal', 12.5],
      ['a string', '500'],
      ['null', null],
    ])('rejects %s', (_label, value) => {
      const result = createPopulationSchema.safeParse(
        validRecord({ population: value })
      );

      expect(result.success).toBe(false);
      expect(fieldsOf(result)).toContain('population');
    });

    it('rejects a missing population', () => {
      const record = validRecord();
      delete record.population;

      const result = createPopulationSchema.safeParse(record);
      expect(result.success).toBe(false);
      expect(fieldsOf(result)).toContain('population');
    });
  });

  describe('reference date', () => {
    it.each(['1800-01-01', '2000-02-29'])('accepts %s', (value) => {
      const result = createPopulationSchema.safeParse(
        validRecord({ referenceDate: value })
      );
      expect(result.success).toBe(true);
    });

    it('accepts today', () => {
      const today = new Date().toISOString().slice(0, 10);
      const result = createPopulationSchema.safeParse(
        validRecord({ referenceDate: today })
      );
      expect(result.success).toBe(true);
    });

    it.each([
      ['wrong format', '01/12/1997'],
      ['year only', '1997'],
      ['impossible day', '2001-02-30'],
      ['impossible month', '2001-13-01'],
      ['before 1800', '1799-12-31'],
      ['not a string', 19971201],
    ])('rejects %s', (_label, value) => {
      const result = createPopulationSchema.safeParse(
        validRecord({ referenceDate: value })
      );

      expect(result.success).toBe(false);
      expect(fieldsOf(result)).toContain('referenceDate');
    });

    it('rejects a date in the future', () => {
      const next = new Date();
      next.setUTCDate(next.getUTCDate() + 2);

      const result = createPopulationSchema.safeParse(
        validRecord({ referenceDate: next.toISOString().slice(0, 10) })
      );

      expect(result.success).toBe(false);
      expect(result.error.issues[0].message).toMatch(/future/i);
    });
  });

  describe('source and other text fields', () => {
    it('rejects a missing source', () => {
      const record = validRecord();
      delete record.source;

      const result = createPopulationSchema.safeParse(record);
      expect(result.success).toBe(false);
      expect(fieldsOf(result)).toContain('source');
    });

    it.each([
      ['a single character', 'a'],
      ['only spaces', '    '],
      ['longer than 200 characters', 'x'.repeat(201)],
    ])('rejects a source that is %s', (_label, value) => {
      const result = createPopulationSchema.safeParse(
        validRecord({ source: value })
      );

      expect(result.success).toBe(false);
      expect(fieldsOf(result)).toContain('source');
    });

    it('rejects a sourceReference over 500 characters', () => {
      const result = createPopulationSchema.safeParse(
        validRecord({ sourceReference: 'x'.repeat(501) })
      );
      expect(fieldsOf(result)).toContain('sourceReference');
    });

    it('rejects notes over 1000 characters', () => {
      const result = createPopulationSchema.safeParse(
        validRecord({ notes: 'x'.repeat(1001) })
      );
      expect(fieldsOf(result)).toContain('notes');
    });

    it('rejects an unknown datePrecision', () => {
      const result = createPopulationSchema.safeParse(
        validRecord({ datePrecision: 'month' })
      );
      expect(fieldsOf(result)).toContain('datePrecision');
    });
  });

  it('rejects unknown fields (strict)', () => {
    const result = createPopulationSchema.safeParse(
      validRecord({ villageId: 5 })
    );

    expect(result.success).toBe(false);
  });
});

describe('populationValidation: updatePopulationSchema', () => {
  it('accepts a partial update', () => {
    expect(updatePopulationSchema.safeParse({ population: 520 }).success).toBe(
      true
    );
  });

  it('does not add defaults, so datePrecision is not overwritten', () => {
    const result = updatePopulationSchema.safeParse({ population: 520 });

    expect(result.data).toEqual({ population: 520 });
  });

  it('allows an empty string to clear notes', () => {
    const result = updatePopulationSchema.safeParse({ notes: '' });
    expect(result.success).toBe(true);
  });

  it('rejects an empty body', () => {
    const result = updatePopulationSchema.safeParse({});

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(
      'At least one field is required'
    );
  });

  it('still validates each field it receives', () => {
    const result = updatePopulationSchema.safeParse({ population: -5 });

    expect(result.success).toBe(false);
    expect(fieldsOf(result)).toContain('population');
  });

  it('rejects unknown fields (strict)', () => {
    expect(updatePopulationSchema.safeParse({ villageId: 1 }).success).toBe(
      false
    );
  });
});

describe('populationValidation: populationRecordRequestSchema', () => {
  it('accepts a create request', () => {
    const result = populationRecordRequestSchema.safeParse({
      action: 'create',
      villageId: 3,
      data: validRecord(),
    });

    expect(result.success).toBe(true);
    expect(result.data.data.datePrecision).toBe('day');
  });

  it('accepts an update request', () => {
    const result = populationRecordRequestSchema.safeParse({
      action: 'update',
      villageId: 3,
      populationRecordId: 7,
      data: { population: 530 },
    });

    expect(result.success).toBe(true);
  });

  it('accepts a delete request without data', () => {
    const result = populationRecordRequestSchema.safeParse({
      action: 'delete',
      villageId: 3,
      populationRecordId: 7,
    });

    expect(result.success).toBe(true);
  });

  it('coerces numeric strings for ids', () => {
    const result = populationRecordRequestSchema.safeParse({
      action: 'delete',
      villageId: '3',
      populationRecordId: '7',
    });

    expect(result.data).toMatchObject({ villageId: 3, populationRecordId: 7 });
  });

  it.each([
    ['an unknown action', { action: 'merge', villageId: 3 }],
    ['a missing action', { villageId: 3, data: validRecord() }],
    [
      'an update without populationRecordId',
      { action: 'update', villageId: 3, data: { population: 1 } },
    ],
    ['a delete without populationRecordId', { action: 'delete', villageId: 3 }],
    ['a create without data', { action: 'create', villageId: 3 }],
    [
      'a create with an invalid record',
      { action: 'create', villageId: 3, data: validRecord({ population: -1 }) },
    ],
    [
      'an update with an empty data object',
      { action: 'update', villageId: 3, populationRecordId: 7, data: {} },
    ],
    [
      'a non-positive village id',
      { action: 'create', villageId: 0, data: validRecord() },
    ],
  ])('rejects %s', (_label, body) => {
    expect(populationRecordRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe('populationValidation: populationHistoryQuerySchema', () => {
  it('applies defaults to an empty query', () => {
    const result = populationHistoryQuerySchema.safeParse({});

    expect(result.data).toEqual({ order: 'asc', page: 1, limit: 20 });
  });

  it('coerces page and limit from strings', () => {
    const result = populationHistoryQuerySchema.safeParse({
      page: '2',
      limit: '50',
      order: 'desc',
      from: '1990-01-01',
      to: '2020-12-31',
    });

    expect(result.data).toEqual({
      page: 2,
      limit: 50,
      order: 'desc',
      from: '1990-01-01',
      to: '2020-12-31',
    });
  });

  it.each([
    ['page 0', { page: '0' }, 'page'],
    ['limit 0', { limit: '0' }, 'limit'],
    ['limit above 100', { limit: '101' }, 'limit'],
    ['a decimal page', { page: '1.5' }, 'page'],
    ['an unknown order', { order: 'newest' }, 'order'],
    ['a bad "from" date', { from: '1990/01/01' }, 'from'],
    ['an impossible "to" date', { to: '2001-02-30' }, 'to'],
  ])('rejects %s', (_label, query, field) => {
    const result = populationHistoryQuerySchema.safeParse(query);

    expect(result.success).toBe(false);
    expect(fieldsOf(result)).toContain(field);
  });

  it('rejects from after to', () => {
    const result = populationHistoryQuerySchema.safeParse({
      from: '2020-01-01',
      to: '2010-01-01',
    });

    expect(result.success).toBe(false);
    expect(fieldsOf(result)).toContain('to');
  });

  it('accepts from equal to to', () => {
    const result = populationHistoryQuerySchema.safeParse({
      from: '2010-01-01',
      to: '2010-01-01',
    });

    expect(result.success).toBe(true);
  });

  it('rejects unknown query parameters (strict)', () => {
    expect(populationHistoryQuerySchema.safeParse({ sort: 'x' }).success).toBe(
      false
    );
  });
});

describe('populationValidation: params schemas', () => {
  it('parses a village id', () => {
    const result = populationVillageParamsSchema.safeParse({ villageId: '12' });
    expect(result.data).toEqual({ villageId: 12 });
  });

  it('parses village and record ids', () => {
    const result = populationRecordParamsSchema.safeParse({
      villageId: '12',
      id: '4',
    });
    expect(result.data).toEqual({ villageId: 12, id: 4 });
  });

  it.each(['abc', '0', '-3', '1.5'])('rejects the id "%s"', (value) => {
    expect(
      populationVillageParamsSchema.safeParse({ villageId: value }).success
    ).toBe(false);
    expect(
      populationRecordParamsSchema.safeParse({ villageId: 1, id: value })
        .success
    ).toBe(false);
  });
});
