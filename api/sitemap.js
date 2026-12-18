const SUPA = 'https://tpmsgvkdjzoidvyiwwfk.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRwbXNndmtkanpvaWR2eWl3d2ZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUzMzc5ODUsImV4cCI6MjEwMDkxMzk4NX0.SP7BFuXEVjsd7kCFROcJ72XAorGCYEJgR-1HmzGjM3M';
const BASE = 'https://www.deligoeats.com';

function slugify(value) {
  return String(value || 'restaurante').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function xmlEscape(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

module.exports = async function handler(req, res) {
  try {
    const urls = [
      '/', '/restaurantes', '/parceiros', '/entregadores',
      '/faq', '/contacto', '/termos', '/privacidade'
    ];
    let offset = 0;
    let rows = [];
    do {
      const response = await fetch(SUPA + '/rest/v1/rpc/get_public_restaurants', {
        method: 'POST',
        headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          p_search: null, p_category: null, p_neighborhood: null,
          p_city: null, p_sort_by: 'rating', p_limit: 100, p_offset: offset
        })
      });
      if (!response.ok) throw new Error('Supabase restaurants query failed: ' + response.status);
      rows = await response.json();
      rows.filter(item => item.is_open === true && item.id && item.name).forEach(item => {
        urls.push('/restaurante/' + slugify(item.name) + '-' + item.id);
      });
      offset += 100;
    } while (rows.length === 100 && offset < 10000);

    const body = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls.map(path => '<url><loc>' + xmlEscape(BASE + path) + '</loc></url>').join('') +
      '</urlset>';
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(body);
  } catch (error) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.status(500).send('Não foi possível gerar o sitemap.');
  }
};
