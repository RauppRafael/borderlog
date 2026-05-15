import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'location_entries'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table
        .integer('user_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')

      table.string('country_code', 2).notNullable()
      table.string('country_name', 100).notNullable()
      table.string('city', 100).nullable()
      table.date('entry_date').notNullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      // One location per day per user
      table.unique(['user_id', 'entry_date'])

      // Index for efficient queries by user and date
      table.index(['user_id', 'entry_date'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
