import * as migration_20261202_071831_initial from './20261202_071831_initial';
import * as migration_20261208_064750_content from './20261208_064750_content';
import * as migration_20261221_071418_media_variants from './20261221_071418_media_variants';
import * as migration_20261223_040324_row_ids from './20261223_040324_row_ids';

export const migrations = [
  {
    up: migration_20261202_071831_initial.up,
    down: migration_20261202_071831_initial.down,
    name: '20261202_071831_initial',
  },
  {
    up: migration_20261208_064750_content.up,
    down: migration_20261208_064750_content.down,
    name: '20261208_064750_content',
  },
  {
    up: migration_20261221_071418_media_variants.up,
    down: migration_20261221_071418_media_variants.down,
    name: '20261221_071418_media_variants',
  },
  {
    up: migration_20261223_040324_row_ids.up,
    down: migration_20261223_040324_row_ids.down,
    name: '20261223_040324_row_ids'
  },
];
