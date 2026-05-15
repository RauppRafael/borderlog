import { queryCollection } from '@nuxt/content/server'
import { countries } from '~/data/countries'
import { taxResidencyRules } from '~/data/tax-residency'

// Only countries with a `lastReviewed` stamp get a dedicated page (the field
// is set when editorial coverage is filled in), so sparse stubs stay out of
// the sitemap.
export default defineSitemapEventHandler(async (event) => {
  const countryUrls = countries
    .filter(country => taxResidencyRules[country.code]?.lastReviewed)
    .map(country => asSitemapUrl({
      loc: `/countries/${country.code.toLowerCase()}`,
      changefreq: 'monthly',
      _i18nTransform: true,
    }))

  const posts = await queryCollection(event, 'blog').all()
  const blogUrls = posts.map(post => asSitemapUrl({
    loc: post.path,
    lastmod: post.date,
    changefreq: 'monthly',
    _i18nTransform: true,
  }))

  return [...countryUrls, ...blogUrls]
})
