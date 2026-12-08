import * as migration_20261202_071831_initial from './20261202_071831_initial';
import * as migration_20261208_064750_content from './20261208_064750_content';

export const migrations = [
  {
    up: migration_20261202_071831_initial.up,
    down: migration_20261202_071831_initial.down,
    name: '20261202_071831_initial',
  },
  {
    up: migration_20261208_064750_content.up,
    down: migration_20261208_064750_content.down,
    name: '20261208_064750_content'
  },
];
