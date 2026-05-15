/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  drive: {
    fs: {
      serve: typeof routes['drive.fs.serve']
    }
  }
  auth: {
    newAccount: {
      store: typeof routes['auth.new_account.store']
    }
    accessToken: {
      store: typeof routes['auth.access_token.store']
      destroy: typeof routes['auth.access_token.destroy']
    }
    googleAuth: {
      store: typeof routes['auth.google_auth.store']
    }
    forgotPassword: {
      store: typeof routes['auth.forgot_password.store']
      update: typeof routes['auth.forgot_password.update']
    }
    updateEmail: {
      update: typeof routes['auth.update_email.update']
    }
  }
  account: {
    profile: {
      show: typeof routes['account.profile.show']
    }
    updateProfile: {
      update: typeof routes['account.update_profile.update']
    }
    updatePassword: {
      update: typeof routes['account.update_password.update']
    }
    updateEmail: {
      store: typeof routes['account.update_email.store']
    }
    avatar: {
      store: typeof routes['account.avatar.store']
      destroy: typeof routes['account.avatar.destroy']
    }
    unlinkGoogle: {
      destroy: typeof routes['account.unlink_google.destroy']
    }
    deleteAccount: {
      destroy: typeof routes['account.delete_account.destroy']
    }
    sessions: {
      index: typeof routes['account.sessions.index']
      destroy: typeof routes['account.sessions.destroy']
    }
  }
  entries: {
    locationEntries: {
      index: typeof routes['entries.location_entries.index']
      store: typeof routes['entries.location_entries.store']
      bulkImport: typeof routes['entries.location_entries.bulk_import']
      update: typeof routes['entries.location_entries.update']
      destroy: typeof routes['entries.location_entries.destroy']
    }
  }
  cities: {
    index: typeof routes['cities.index']
  }
}
