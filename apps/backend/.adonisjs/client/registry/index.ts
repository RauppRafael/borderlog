/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

const placeholder: any = {}

const routes = {
  'drive.fs.serve': {
    methods: ["GET","HEAD"],
    pattern: '/uploads/*',
    tokens: [{"old":"/uploads/*","type":0,"val":"uploads","end":""},{"old":"/uploads/*","type":2,"val":"*","end":""}],
    types: placeholder as Registry['drive.fs.serve']['types'],
  },
  'auth.new_account.store': {
    methods: ["POST"],
    pattern: '/v1/auth/signup',
    tokens: [{"old":"/v1/auth/signup","type":0,"val":"v1","end":""},{"old":"/v1/auth/signup","type":0,"val":"auth","end":""},{"old":"/v1/auth/signup","type":0,"val":"signup","end":""}],
    types: placeholder as Registry['auth.new_account.store']['types'],
  },
  'auth.access_token.store': {
    methods: ["POST"],
    pattern: '/v1/auth/login',
    tokens: [{"old":"/v1/auth/login","type":0,"val":"v1","end":""},{"old":"/v1/auth/login","type":0,"val":"auth","end":""},{"old":"/v1/auth/login","type":0,"val":"login","end":""}],
    types: placeholder as Registry['auth.access_token.store']['types'],
  },
  'auth.access_token.destroy': {
    methods: ["POST"],
    pattern: '/v1/auth/logout',
    tokens: [{"old":"/v1/auth/logout","type":0,"val":"v1","end":""},{"old":"/v1/auth/logout","type":0,"val":"auth","end":""},{"old":"/v1/auth/logout","type":0,"val":"logout","end":""}],
    types: placeholder as Registry['auth.access_token.destroy']['types'],
  },
  'auth.google_auth.store': {
    methods: ["POST"],
    pattern: '/v1/auth/google',
    tokens: [{"old":"/v1/auth/google","type":0,"val":"v1","end":""},{"old":"/v1/auth/google","type":0,"val":"auth","end":""},{"old":"/v1/auth/google","type":0,"val":"google","end":""}],
    types: placeholder as Registry['auth.google_auth.store']['types'],
  },
  'auth.forgot_password.store': {
    methods: ["POST"],
    pattern: '/v1/auth/forgot-password',
    tokens: [{"old":"/v1/auth/forgot-password","type":0,"val":"v1","end":""},{"old":"/v1/auth/forgot-password","type":0,"val":"auth","end":""},{"old":"/v1/auth/forgot-password","type":0,"val":"forgot-password","end":""}],
    types: placeholder as Registry['auth.forgot_password.store']['types'],
  },
  'auth.forgot_password.update': {
    methods: ["POST"],
    pattern: '/v1/auth/reset-password',
    tokens: [{"old":"/v1/auth/reset-password","type":0,"val":"v1","end":""},{"old":"/v1/auth/reset-password","type":0,"val":"auth","end":""},{"old":"/v1/auth/reset-password","type":0,"val":"reset-password","end":""}],
    types: placeholder as Registry['auth.forgot_password.update']['types'],
  },
  'auth.update_email.update': {
    methods: ["POST"],
    pattern: '/v1/auth/confirm-email',
    tokens: [{"old":"/v1/auth/confirm-email","type":0,"val":"v1","end":""},{"old":"/v1/auth/confirm-email","type":0,"val":"auth","end":""},{"old":"/v1/auth/confirm-email","type":0,"val":"confirm-email","end":""}],
    types: placeholder as Registry['auth.update_email.update']['types'],
  },
  'account.profile.show': {
    methods: ["GET","HEAD"],
    pattern: '/v1/account/profile',
    tokens: [{"old":"/v1/account/profile","type":0,"val":"v1","end":""},{"old":"/v1/account/profile","type":0,"val":"account","end":""},{"old":"/v1/account/profile","type":0,"val":"profile","end":""}],
    types: placeholder as Registry['account.profile.show']['types'],
  },
  'account.update_profile.update': {
    methods: ["PATCH"],
    pattern: '/v1/account/profile',
    tokens: [{"old":"/v1/account/profile","type":0,"val":"v1","end":""},{"old":"/v1/account/profile","type":0,"val":"account","end":""},{"old":"/v1/account/profile","type":0,"val":"profile","end":""}],
    types: placeholder as Registry['account.update_profile.update']['types'],
  },
  'account.update_password.update': {
    methods: ["PATCH"],
    pattern: '/v1/account/password',
    tokens: [{"old":"/v1/account/password","type":0,"val":"v1","end":""},{"old":"/v1/account/password","type":0,"val":"account","end":""},{"old":"/v1/account/password","type":0,"val":"password","end":""}],
    types: placeholder as Registry['account.update_password.update']['types'],
  },
  'account.update_email.store': {
    methods: ["POST"],
    pattern: '/v1/account/email',
    tokens: [{"old":"/v1/account/email","type":0,"val":"v1","end":""},{"old":"/v1/account/email","type":0,"val":"account","end":""},{"old":"/v1/account/email","type":0,"val":"email","end":""}],
    types: placeholder as Registry['account.update_email.store']['types'],
  },
  'account.avatar.store': {
    methods: ["POST"],
    pattern: '/v1/account/avatar',
    tokens: [{"old":"/v1/account/avatar","type":0,"val":"v1","end":""},{"old":"/v1/account/avatar","type":0,"val":"account","end":""},{"old":"/v1/account/avatar","type":0,"val":"avatar","end":""}],
    types: placeholder as Registry['account.avatar.store']['types'],
  },
  'account.avatar.destroy': {
    methods: ["DELETE"],
    pattern: '/v1/account/avatar',
    tokens: [{"old":"/v1/account/avatar","type":0,"val":"v1","end":""},{"old":"/v1/account/avatar","type":0,"val":"account","end":""},{"old":"/v1/account/avatar","type":0,"val":"avatar","end":""}],
    types: placeholder as Registry['account.avatar.destroy']['types'],
  },
  'account.unlink_google.destroy': {
    methods: ["DELETE"],
    pattern: '/v1/account/google',
    tokens: [{"old":"/v1/account/google","type":0,"val":"v1","end":""},{"old":"/v1/account/google","type":0,"val":"account","end":""},{"old":"/v1/account/google","type":0,"val":"google","end":""}],
    types: placeholder as Registry['account.unlink_google.destroy']['types'],
  },
  'account.delete_account.destroy': {
    methods: ["DELETE"],
    pattern: '/v1/account',
    tokens: [{"old":"/v1/account","type":0,"val":"v1","end":""},{"old":"/v1/account","type":0,"val":"account","end":""}],
    types: placeholder as Registry['account.delete_account.destroy']['types'],
  },
  'account.sessions.index': {
    methods: ["GET","HEAD"],
    pattern: '/v1/account/sessions',
    tokens: [{"old":"/v1/account/sessions","type":0,"val":"v1","end":""},{"old":"/v1/account/sessions","type":0,"val":"account","end":""},{"old":"/v1/account/sessions","type":0,"val":"sessions","end":""}],
    types: placeholder as Registry['account.sessions.index']['types'],
  },
  'account.sessions.destroy': {
    methods: ["DELETE"],
    pattern: '/v1/account/sessions/:id',
    tokens: [{"old":"/v1/account/sessions/:id","type":0,"val":"v1","end":""},{"old":"/v1/account/sessions/:id","type":0,"val":"account","end":""},{"old":"/v1/account/sessions/:id","type":0,"val":"sessions","end":""},{"old":"/v1/account/sessions/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['account.sessions.destroy']['types'],
  },
  'entries.location_entries.index': {
    methods: ["GET","HEAD"],
    pattern: '/v1/entries',
    tokens: [{"old":"/v1/entries","type":0,"val":"v1","end":""},{"old":"/v1/entries","type":0,"val":"entries","end":""}],
    types: placeholder as Registry['entries.location_entries.index']['types'],
  },
  'entries.location_entries.store': {
    methods: ["POST"],
    pattern: '/v1/entries',
    tokens: [{"old":"/v1/entries","type":0,"val":"v1","end":""},{"old":"/v1/entries","type":0,"val":"entries","end":""}],
    types: placeholder as Registry['entries.location_entries.store']['types'],
  },
  'entries.location_entries.bulk_import': {
    methods: ["POST"],
    pattern: '/v1/entries/bulk',
    tokens: [{"old":"/v1/entries/bulk","type":0,"val":"v1","end":""},{"old":"/v1/entries/bulk","type":0,"val":"entries","end":""},{"old":"/v1/entries/bulk","type":0,"val":"bulk","end":""}],
    types: placeholder as Registry['entries.location_entries.bulk_import']['types'],
  },
  'entries.location_entries.update': {
    methods: ["PUT"],
    pattern: '/v1/entries/:id',
    tokens: [{"old":"/v1/entries/:id","type":0,"val":"v1","end":""},{"old":"/v1/entries/:id","type":0,"val":"entries","end":""},{"old":"/v1/entries/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['entries.location_entries.update']['types'],
  },
  'entries.location_entries.destroy': {
    methods: ["DELETE"],
    pattern: '/v1/entries/:id',
    tokens: [{"old":"/v1/entries/:id","type":0,"val":"v1","end":""},{"old":"/v1/entries/:id","type":0,"val":"entries","end":""},{"old":"/v1/entries/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['entries.location_entries.destroy']['types'],
  },
  'cities.index': {
    methods: ["GET","HEAD"],
    pattern: '/v1/cities/:countryCode',
    tokens: [{"old":"/v1/cities/:countryCode","type":0,"val":"v1","end":""},{"old":"/v1/cities/:countryCode","type":0,"val":"cities","end":""},{"old":"/v1/cities/:countryCode","type":1,"val":"countryCode","end":""}],
    types: placeholder as Registry['cities.index']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
