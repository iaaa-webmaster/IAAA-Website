import {defineArrayMember, defineField, defineType} from 'sanity'
import {toneField} from './shared'

export const newsSection = defineType({
  name: 'newsSection',
  title: 'News grid section',
  type: 'object',
  fields: [
    defineField({name: 'eyebrow', type: 'string'}),
    defineField({name: 'heading', type: 'string', validation: (r) => r.required()}),
    toneField,
    defineField({
      name: 'items',
      type: 'array',
      description: 'Leave empty to show all news items, newest first.',
      of: [defineArrayMember({type: 'reference', to: [{type: 'newsItem'}]})],
    }),
    defineField({
      name: 'limit',
      title: 'Show at most',
      type: 'number',
      description:
        'How many news cards to show here, e.g. 8 on the home page. Leave empty to show all.',
      validation: (r) => r.integer().min(1),
    }),
    defineField({
      name: 'moreLink',
      title: 'Link below the cards',
      type: 'cta',
      description: 'e.g. "View all news" pointing to /news.',
    }),
  ],
  preview: {select: {title: 'heading'}, prepare: ({title}) => ({title, subtitle: 'News grid'})},
})
