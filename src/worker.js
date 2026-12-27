/* Routes blog.d3vilsnar3.com onto the same static assets as d3vilsnar3.com.
   - blog host:  /            -> public/blog/
                 /<post>/     -> public/blog/<post>/
                 /file.ext    -> public/blog/file.ext, else public/file.ext (shared css/js/img)
                 anything else (/systems/, /about/ ...) -> redirect to the main site
   - main host:  /blog and /blog/* -> 301 to the blog host
*/
const BLOG = "blog.d3vilsnar3.com";
const MAIN = "https://d3vilsnar3.com";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.hostname !== BLOG) {
      if (url.pathname === "/blog" || url.pathname.startsWith("/blog/")) {
        const rest = url.pathname.slice("/blog".length) || "/";
        return Response.redirect(`https://${BLOG}${rest}${url.search}`, 301);
      }
      return env.ASSETS.fetch(request);
    }

    let p = url.pathname;
    if (p === "/blog" || p.startsWith("/blog/")) {
      return Response.redirect(`https://${BLOG}${p.slice("/blog".length) || "/"}${url.search}`, 301);
    }

    const get = (path) => env.ASSETS.fetch(new Request(new URL(path + url.search, url), request));
    const hasExt = /\.[a-z0-9]+$/i.test(p);

    if (p === "/sitemap.xml" || p === "/robots.txt") return get("/blog" + p);

    if (hasExt) {
      const r = await get("/blog" + p);
      return r.status === 404 ? get(p) : r;
    }

    if (!p.endsWith("/")) p += "/";
    const page = await get("/blog" + p);
    if (page.status !== 404) return page;
    return Response.redirect(MAIN + url.pathname + url.search, 302);
  },
};
