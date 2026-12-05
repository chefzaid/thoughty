/**
 * Life tracking logs for the development seed (ADR 0029 › Logs, slice 6): items in the full example's logs for test (1),
 * deterministic, up to `today`. Trips (two to four a year since 2019, with a bucket list of wishes by region and one
 * planned), festivals (one or two a summer, and wishes), books (several a year, one under way, a few wished for),
 * purchases (a handful a year) and three past relationships. Each item's values are checked against its log's fields
 * by `findInvalidLifeLogItems`, as the API would check them.
 */
import { LIFE_LOG_ITEM_TITLE_MAX_LENGTH } from '../../src/modules/life/dto';
import type { LifeLogItemStatus } from '../../src/database/entities';
import { resolveFieldDefinition, storedLogValue } from '../../src/modules/life/life-log-fields';
import { storedFieldDefinition } from '../../src/modules/life/life-logs.service';
import type { LifeTemplateArea, LifeTemplateLog } from '../../src/modules/life/life-template-catalog';
import { between, chance, createRng, pick, type Rng } from './seed-content';
import { query } from './db';

/** One field's value of a seeded item, by the field's key: a number or a choice's key, words, or a day. */
interface LifeSeedItemValue {
    value?: number;
    text?: string;
    date?: string;
}

export interface LifeSeedLogItem {
    title: string;
    status: LifeLogItemStatus;
    occurredOn: string | null;
    endedOn: string | null;
    values: Record<string, LifeSeedItemValue>;
}

/** The items of each log, by `area/log` key. */
export type LifeLogSeed = ReadonlyMap<string, LifeSeedLogItem[]>;

const FIRST_YEAR = 2019;
/** A choice's key as the catalogue numbers its options (from 1): Europe, Africa, Americas, Asia, Oceania. */
const REGION = { europe: 1, africa: 2, americas: 3, asia: 4, oceania: 5 } as const;
const TRIPS: readonly [country: string, cities: string, region: number][] = [
    ['Portugal', 'Lisbon, Porto', REGION.europe], ['Spain', 'Seville, Granada', REGION.europe], ['Italy', 'Rome, Florence', REGION.europe],
    ['Greece', 'Athens, Naxos', REGION.europe], ['Morocco', 'Marrakesh, Essaouira', REGION.africa], ['Canada', 'Montreal, Quebec City', REGION.americas],
    ['Mexico', 'Mexico City, Oaxaca', REGION.americas], ['Vietnam', 'Hanoi, Hoi An', REGION.asia], ['Germany', 'Berlin', REGION.europe],
    ['Netherlands', 'Amsterdam, Utrecht', REGION.europe], ['Scotland', 'Edinburgh, Skye', REGION.europe], ['Tunisia', 'Tunis, Djerba', REGION.africa],
];
const BUCKET_LIST: readonly [title: string, region: number][] = [
    ['Japan in cherry blossom season', REGION.asia], ['Iceland’s ring road', REGION.europe], ['Machu Picchu', REGION.americas],
    ['New Zealand’s South Island', REGION.oceania], ['Namibia’s dunes', REGION.africa], ['Patagonia', REGION.americas],
];
const TRIP_NOTES = ['Rained half the time, loved it anyway.', 'Too short.', 'Walked everywhere.', 'Best food of the year.', 'Would go back in spring.'];
const FESTIVALS: readonly [title: string, artists: string][] = [
    ['Primavera Sound', 'Pulp, Bjork'], ['Rock en Seine', 'Arctic Monkeys'], ['Les Nuits Sonores', 'Jamie xx, Peggy Gou'],
    ['Sonar', 'Bicep, Floating Points'], ['Montreux Jazz', 'Herbie Hancock'], ['Paleo', 'Florence and the Machine'],
];
const BOOKS: readonly [title: string, author: string, themes: string][] = [
    ['The Left Hand of Darkness', 'Ursula K. Le Guin', 'Gender, politics'], ['Middlemarch', 'George Eliot', 'Marriage, ambition'],
    ['The Remains of the Day', 'Kazuo Ishiguro', 'Memory, duty'], ['Dune', 'Frank Herbert', 'Power, ecology'],
    ['Stoner', 'John Williams', 'Work, quiet lives'], ['The Overstory', 'Richard Powers', 'Trees, activism'],
    ['Pachinko', 'Min Jin Lee', 'Family, exile'], ['Piranesi', 'Susanna Clarke', 'Solitude, wonder'],
    ['A Gentleman in Moscow', 'Amor Towles', 'Confinement, friendship'], ['The Name of the Rose', 'Umberto Eco', 'Faith, mystery'],
    ['Station Eleven', 'Emily St. John Mandel', 'Art, collapse'], ['Klara and the Sun', 'Kazuo Ishiguro', 'Love, machines'],
    ['The Dispossessed', 'Ursula K. Le Guin', 'Utopia, freedom'], ['East of Eden', 'John Steinbeck', 'Family, choice'],
    ['Never Let Me Go', 'Kazuo Ishiguro', 'Memory, mortality'], ['The Master and Margarita', 'Mikhail Bulgakov', 'Satire, love'],
];
const PURCHASES: readonly [title: string, category: number, min: number, max: number][] = [
    ['Laptop', 1, 900, 1800], ['Headphones', 1, 80, 350], ['Phone', 1, 300, 1000], ['Winter coat', 2, 120, 300], ['Running shoes', 2, 70, 160],
    ['Sofa', 3, 600, 1500], ['Desk lamp', 3, 30, 120], ['Garden chairs', 4, 60, 200], ['Seeds and pots', 4, 15, 60], ['Bicycle repair', 5, 40, 150],
];

const pad = (value: number) => String(value).padStart(2, '0');
const dayIn = (rng: Rng, year: number, months: readonly [number, number]) =>
    `${year}-${pad(between(rng, months[0], months[1]))}-${pad(between(rng, 1, 28))}`;
const addDays = (day: string, days: number) => {
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
};
const done = (title: string, occurredOn: string, values: LifeSeedLogItem['values'], endedOn: string | null = null): LifeSeedLogItem =>
    ({ title, status: 'done', occurredOn, endedOn, values });
const wish = (title: string, values: LifeSeedLogItem['values']): LifeSeedLogItem => ({ title, status: 'wishlist', occurredOn: null, endedOn: null, values });

function trips(rng: Rng, today: string, years: number[]): LifeSeedLogItem[] {
    const items = years.flatMap((year) => Array.from({ length: between(rng, 2, 4) }, () => {
        const [country, cities, region] = pick(rng, TRIPS);
        const start = dayIn(rng, year, [1, 12]);
        return done(cities.split(',')[0], start, {
            country: { text: country },
            cities: { text: cities },
            region: { value: region },
            company: { value: between(rng, 1, 4) },
            expenses: { value: between(rng, 3, 30) * 50 },
            rating: { value: between(rng, 3, 5) },
            ...(chance(rng, 0.4) ? { comments: { text: pick(rng, TRIP_NOTES) } } : {}),
        }, addDays(start, between(rng, 2, 12)));
    }));
    const nextYear = Number(today.slice(0, 4)) + 1;
    return [
        ...items.filter((item) => item.endedOn! < today),
        ...BUCKET_LIST.map(([title, region]) => wish(title, { region: { value: region } })),
        { title: 'Lake Como', status: 'planned', occurredOn: `${nextYear}-06-12`, endedOn: `${nextYear}-06-19`, values: { country: { text: 'Italy' }, region: { value: REGION.europe }, company: { value: 2 } } },
    ];
}

function festivals(rng: Rng, today: string, years: number[]): LifeSeedLogItem[] {
    const items = years.flatMap((year) => Array.from({ length: between(rng, 1, 2) }, () => {
        const [title, artists] = pick(rng, FESTIVALS);
        const start = dayIn(rng, year, [6, 8]);
        return done(title, start, {
            artists: { text: artists },
            company: { value: between(rng, 2, 3) },
            rating: { value: between(rng, 3, 5) },
            ...(chance(rng, 0.5) ? { discoveries: { text: 'A small stage act I keep listening to.' } } : {}),
        }, addDays(start, 2));
    }));
    return [...items.filter((item) => item.endedOn! < today), wish('Glastonbury', {}), wish('Fuji Rock', {})];
}

function books(rng: Rng, today: string, years: number[]): LifeSeedLogItem[] {
    let next = 0;
    const read = years.flatMap((year) => Array.from({ length: between(rng, 3, 6) }, () => {
        const [title, author, themes] = BOOKS[next++ % BOOKS.length];
        return done(title, dayIn(rng, year, [1, 12]), {
            author: { text: author }, format: { value: between(rng, 1, 3) }, themes: { text: themes }, rating: { value: between(rng, 2, 5) },
        });
    })).filter((item) => item.occurredOn! < today);
    return [
        ...read,
        { title: 'War and Peace', status: 'in_progress', occurredOn: addDays(today, -40), endedOn: null, values: { author: { text: 'Leo Tolstoy' }, format: { value: 1 } } },
        wish('The Brothers Karamazov', { author: { text: 'Fyodor Dostoevsky' } }),
        wish('Beloved', { author: { text: 'Toni Morrison' } }),
        { title: 'Ulysses', status: 'abandoned', occurredOn: '2021-02-10', endedOn: null, values: { author: { text: 'James Joyce' }, format: { value: 2 } } },
    ];
}

function purchases(rng: Rng, today: string, years: number[]): LifeSeedLogItem[] {
    return years.flatMap((year) => Array.from({ length: between(rng, 3, 7) }, () => {
        const [title, category, min, max] = pick(rng, PURCHASES);
        return done(title, dayIn(rng, year, [1, 12]), { category: { value: category }, cost: { value: between(rng, min, max) } });
    })).filter((item) => item.occurredOn! < today);
}

const PAST_RELATIONSHIPS: LifeSeedLogItem[] = [
    done('Camille', '2014-03-01', { quality: { value: 4 }, lessons: { text: 'Say what matters sooner.' } }, '2016-08-31'),
    done('Sam', '2017-05-01', { quality: { value: 2 }, lessons: { text: 'Different plans for the future.' } }, '2018-11-30'),
    done('Alex', '2021-02-01', { quality: { value: 4 } }, '2023-06-30'),
];

/** The items of the example's logs, up to `today` (`YYYY-MM-DD`). */
export function buildLifeLogSeed(today: string): LifeLogSeed {
    const rng = createRng(61);
    const years = Array.from({ length: Number(today.slice(0, 4)) - FIRST_YEAR + 1 }, (_, index) => FIRST_YEAR + index);
    return new Map<string, LifeSeedLogItem[]>([
        ['socials/past-relationships', PAST_RELATIONSHIPS],
        ['travels/trips', trips(rng, today, years)],
        ['activities/festivals', festivals(rng, today, years)],
        ['activities/books', books(rng, today, years)],
        ['goods/purchases', purchases(rng, today, years)],
    ]);
}

/** Every seeded item its log would refuse, as `area/log title: reason`: a value off its field, a field it lacks, a title or days that do not work. */
export function findInvalidLifeLogItems(areas: readonly LifeTemplateArea[], seed: LifeLogSeed): string[] {
    const logs = new Map<string, LifeTemplateLog>(areas.flatMap((area) => area.logs.map((log) => [`${area.key}/${log.key}`, log] as const)));
    return [...seed.entries()].flatMap(([key, items]) => {
        const log = logs.get(key);
        if (!log) return [`${key}: no such log in the example`];
        return items.flatMap((item) => itemProblems(log, item).map((problem) => `${key} ${item.title}: ${problem}`));
    });
}

function itemProblems(log: LifeTemplateLog, item: LifeSeedLogItem): string[] {
    const problems: string[] = [];
    if (item.title.length === 0 || item.title.length > LIFE_LOG_ITEM_TITLE_MAX_LENGTH) problems.push('title');
    if (item.endedOn !== null && (item.occurredOn === null || item.endedOn < item.occurredOn)) problems.push('days');
    for (const [fieldKey, value] of Object.entries(item.values)) {
        const field = log.fields.find((candidate) => candidate.key === fieldKey);
        if (!field) {
            problems.push(`no field ${fieldKey}`);
            continue;
        }
        try {
            storedLogValue(resolveFieldDefinition(null, field), { fieldId: 0, ...value });
        } catch {
            problems.push(`${fieldKey} ${value.value ?? value.text ?? value.date}`);
        }
    }
    return problems;
}

export function countLifeLogItems(seed: LifeLogSeed): number {
    return [...seed.values()].reduce((sum, items) => sum + items.length, 0);
}

/** Writes an area's logs, their fields and the seeded items with their values. */
export async function insertLifeLogs(areaId: number, area: LifeTemplateArea, seed: LifeLogSeed): Promise<void> {
    for (const [position, log] of area.logs.entries()) {
        const [{ id: logId }] = await query<{ id: number }>(
            'INSERT INTO life_logs (area_id, name, icon, position) VALUES ($1, $2, $3, $4) RETURNING id',
            [areaId, log.name, log.icon, position],
        );
        const fields = new Map<string, { id: number; definition: ReturnType<typeof resolveFieldDefinition> }>();
        for (const [fieldPosition, field] of log.fields.entries()) {
            const definition = resolveFieldDefinition(null, field);
            const stored = storedFieldDefinition(definition);
            const [{ id }] = await query<{ id: number }>(
                `INSERT INTO life_log_fields (log_id, name, type, min_value, max_value, unit, labels, position)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
                [logId, field.name, stored.type, stored.minValue, stored.maxValue, stored.unit, JSON.stringify(stored.labels), fieldPosition],
            );
            fields.set(field.key, { id, definition });
        }
        for (const item of seed.get(`${area.key}/${log.key}`) ?? []) {
            const [{ id: itemId }] = await query<{ id: number }>(
                'INSERT INTO life_log_items (log_id, title, status, occurred_on, ended_on) VALUES ($1, $2, $3, $4, $5) RETURNING id',
                [logId, item.title, item.status, item.occurredOn, item.endedOn],
            );
            for (const [fieldKey, value] of Object.entries(item.values)) {
                const field = fields.get(fieldKey)!;
                const stored = storedLogValue(field.definition, { fieldId: field.id, ...value })!;
                await query(
                    `INSERT INTO life_log_item_values (item_id, field_id, number_value, choice_value, text_value, date_value) VALUES ($1, $2, $3, $4, $5, $6)`,
                    [itemId, field.id, stored.numberValue, stored.choiceValue, stored.textValue, stored.dateValue],
                );
            }
        }
    }
}
