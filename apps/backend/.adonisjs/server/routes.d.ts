import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'drive.fs.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'auth.new_account.store': { paramsTuple?: []; params?: {} }
    'auth.access_token.store': { paramsTuple?: []; params?: {} }
    'auth.access_token.destroy': { paramsTuple?: []; params?: {} }
    'auth.google_auth.store': { paramsTuple?: []; params?: {} }
    'auth.forgot_password.store': { paramsTuple?: []; params?: {} }
    'auth.forgot_password.update': { paramsTuple?: []; params?: {} }
    'auth.update_email.update': { paramsTuple?: []; params?: {} }
    'account.profile.show': { paramsTuple?: []; params?: {} }
    'account.update_profile.update': { paramsTuple?: []; params?: {} }
    'account.update_password.update': { paramsTuple?: []; params?: {} }
    'account.update_email.store': { paramsTuple?: []; params?: {} }
    'account.avatar.store': { paramsTuple?: []; params?: {} }
    'account.avatar.destroy': { paramsTuple?: []; params?: {} }
    'account.unlink_google.destroy': { paramsTuple?: []; params?: {} }
    'account.delete_account.destroy': { paramsTuple?: []; params?: {} }
    'account.sessions.index': { paramsTuple?: []; params?: {} }
    'account.sessions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'entries.location_entries.index': { paramsTuple?: []; params?: {} }
    'entries.location_entries.store': { paramsTuple?: []; params?: {} }
    'entries.location_entries.bulk_import': { paramsTuple?: []; params?: {} }
    'entries.location_entries.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'entries.location_entries.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'cities.index': { paramsTuple: [ParamValue]; params: {'countryCode': ParamValue} }
  }
  GET: {
    'drive.fs.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'account.profile.show': { paramsTuple?: []; params?: {} }
    'account.sessions.index': { paramsTuple?: []; params?: {} }
    'entries.location_entries.index': { paramsTuple?: []; params?: {} }
    'cities.index': { paramsTuple: [ParamValue]; params: {'countryCode': ParamValue} }
  }
  HEAD: {
    'drive.fs.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'account.profile.show': { paramsTuple?: []; params?: {} }
    'account.sessions.index': { paramsTuple?: []; params?: {} }
    'entries.location_entries.index': { paramsTuple?: []; params?: {} }
    'cities.index': { paramsTuple: [ParamValue]; params: {'countryCode': ParamValue} }
  }
  POST: {
    'auth.new_account.store': { paramsTuple?: []; params?: {} }
    'auth.access_token.store': { paramsTuple?: []; params?: {} }
    'auth.access_token.destroy': { paramsTuple?: []; params?: {} }
    'auth.google_auth.store': { paramsTuple?: []; params?: {} }
    'auth.forgot_password.store': { paramsTuple?: []; params?: {} }
    'auth.forgot_password.update': { paramsTuple?: []; params?: {} }
    'auth.update_email.update': { paramsTuple?: []; params?: {} }
    'account.update_email.store': { paramsTuple?: []; params?: {} }
    'account.avatar.store': { paramsTuple?: []; params?: {} }
    'entries.location_entries.store': { paramsTuple?: []; params?: {} }
    'entries.location_entries.bulk_import': { paramsTuple?: []; params?: {} }
  }
  PATCH: {
    'account.update_profile.update': { paramsTuple?: []; params?: {} }
    'account.update_password.update': { paramsTuple?: []; params?: {} }
  }
  DELETE: {
    'account.avatar.destroy': { paramsTuple?: []; params?: {} }
    'account.unlink_google.destroy': { paramsTuple?: []; params?: {} }
    'account.delete_account.destroy': { paramsTuple?: []; params?: {} }
    'account.sessions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'entries.location_entries.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PUT: {
    'entries.location_entries.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}