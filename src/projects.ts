// Only explicitly approved work samples may generate public pages.
import * as service from './posts/service.md'
import * as ups from './posts/ups.md'
export const projects = { service, ups }
for (const post of Object.values(projects)) {
 if (!post.frontmatter.title || !post.frontmatter.tag || !/^\d{4}-\d{2}-\d{2}$/.test(post.frontmatter.date))
   throw new Error('Invalid project metadata')
}
