import type { Repository } from 'typeorm';
import type { Setting } from '@/database/entities';
import { DEFAULT_FORMAT, validateFormatConfig, type FormatConfig } from '@/common/utils';
import type { FormatConfigDto } from './dto';

/** The writer's TXT file layout: their saved settings (`io_<key>`) over the defaults. */
export async function readFormatConfig(settings: Repository<Setting>, userId: number): Promise<FormatConfig> {
  const rows = await settings.find({ where: { userId } });
  const formatConfig: Partial<FormatConfig> = { ...DEFAULT_FORMAT };
  for (const setting of rows) {
    if (setting.key.startsWith('io_')) {
      const key = setting.key.replace('io_', '') as keyof FormatConfig;
      (formatConfig as Record<string, string>)[key] = setting.value;
    }
  }
  return validateFormatConfig(formatConfig);
}

/** Saves the writer's TXT file layout, each setting as its own row, and returns it as saved. */
export async function saveFormatConfig(settings: Repository<Setting>, userId: number, dto: FormatConfigDto): Promise<FormatConfig> {
  const config = validateFormatConfig(dto);
  for (const [key, value] of Object.entries(config)) {
    const serializedValue =
      typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : JSON.stringify(value);
    await settings.upsert({ userId, key: `io_${key}`, value: serializedValue }, ['userId', 'key']);
  }
  return config;
}
