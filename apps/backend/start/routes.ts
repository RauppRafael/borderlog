/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router
  .group(() => {
    // Auth routes
    router
      .group(() => {
        router.post('signup', [controllers.NewAccount, 'store'])
        router.post('login', [controllers.AccessToken, 'store'])
        router.post('logout', [controllers.AccessToken, 'destroy']).use(middleware.auth())
        router.post('google', [controllers.GoogleAuth, 'store'])

        // Password reset (public)
        router.post('forgot-password', [controllers.ForgotPassword, 'store'])
        router.post('reset-password', [controllers.ForgotPassword, 'update'])

        // Email change confirmation is a public endpoint — the user is
        // authenticated by the single-use token delivered over email.
        router.post('confirm-email', [controllers.UpdateEmail, 'update'])
      })
      .prefix('auth')
      .as('auth')

    // Account routes (protected)
    router
      .group(() => {
        router.get('/profile', [controllers.Profile, 'show'])
        router.patch('/profile', [controllers.UpdateProfile, 'update'])
        router.patch('/password', [controllers.UpdatePassword, 'update'])
        router.post('/email', [controllers.UpdateEmail, 'store'])
        router.post('/avatar', [controllers.Avatar, 'store'])
        router.delete('/avatar', [controllers.Avatar, 'destroy'])
        router.delete('/google', [controllers.UnlinkGoogle, 'destroy'])
        router.delete('/', [controllers.DeleteAccount, 'destroy'])

        router.get('/sessions', [controllers.Sessions, 'index'])
        router.delete('/sessions/:id', [controllers.Sessions, 'destroy'])
      })
      .prefix('account')
      .as('account')
      .use(middleware.auth())

    // Location entries (protected)
    router
      .group(() => {
        router.get('/', [controllers.LocationEntries, 'index'])
        router.post('/', [controllers.LocationEntries, 'store'])
        router.post('/bulk', [controllers.LocationEntries, 'bulkImport'])
        router.put('/:id', [controllers.LocationEntries, 'update'])
        router.delete('/:id', [controllers.LocationEntries, 'destroy'])
      })
      .prefix('entries')
      .as('entries')
      .use(middleware.auth())

    // Cities lookup (public — used by the country picker for guests and users alike)
    router.get('cities/:countryCode', [controllers.Cities, 'index']).as('cities.index')
  })
  .prefix('/v1')
