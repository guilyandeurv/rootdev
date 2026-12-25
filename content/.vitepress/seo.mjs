/* Référencement : titre, description, adresse canonique et indexation de chaque
   page, déduits du Markdown. Rien à remplir à la main, sauf pour les pages sans
   texte (accueil et sommaires), qui portent leur `description` en frontmatter. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const SITE = 'https://rootdev.fr'
const CONTENU = fileURLToPath(new URL('..', import.meta.url))

/* En dessous, la page est une ébauche : elle reste lisible sur le site, mais
   les moteurs ne l'indexent pas. Elle le redevient d'elle-même une fois écrite. */
const MOTS_MINIMUM = 60

/* Le sujet ajouté au titre des pages d'un dossier. Sans lui, Google verrait
   plusieurs « Introduction » et deux « Routage ». Le premier préfixe qui
   correspond l'emporte : les plus précis d'abord. */
const SUJETS = [
  ['certification/securityplus/', 'Security+'],
  ['cybersecurite/cyberdefense/splunk/', 'Splunk'],
  ['cybersecurite/cyberdefense/detection/', 'Détection'],
  ['cybersecurite/gouv/', 'Gouvernance'],
  ['cybersecurite/outils/', 'Outils de cybersécurité'],
  ['cybersecurite/web/', 'Sécurité web'],
  ['environnement/cisco/', 'Cisco'],
  ['environnement/juniper/', 'Juniper'],
  ['environnement/cloud/', 'Cloud'],
  ['environnement/linux/ansible/', 'Ansible'],
  ['environnement/linux/redhat/', 'RHEL'],
  ['environnement/linux/virtualisation/proxmox/', 'Proxmox'],
  ['environnement/linux/', 'Linux'],
  ['environnement/winserv/powershell/', 'PowerShell'],
  ['environnement/winserv/', 'Windows Server'],
  ['programmation/c/', 'Langage C'],
  ['programmation/javascript/', 'JavaScript'],
  ['programmation/python/', 'Python'],
  ['programmation/ruby/', 'Ruby'],
  ['reseaux/crypto/', 'Cryptographie'],
  ['reseaux/depannage/', 'Dépannage réseau'],
  ['reseaux/durcissement/', 'Durcissement réseau'],
]

/** Le texte d'une page, sans frontmatter, scripts, code ni encadré de sources. */
function corps(page) {
  return readFileSync(join(CONTENU, page), 'utf8')
    .replace(/^---\r?\n[\s\S]*?\r?\n---/, '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/^::: info Sources[\s\S]*?^:::/gm, '')
    .replace(/<[^>]+>/g, '')
}

const estEbauche = (page) =>
  corps(page).replace(/^#.*$/gm, '').split(/\s+/).filter(Boolean).length < MOTS_MINIMUM

/** Les sommaires sont dessinés par un composant : leur Markdown est vide. */
const estIndexee = (page, frontmatter) =>
  frontmatter.layout === 'page' ? Boolean(frontmatter.description) : !estEbauche(page)

/** Le premier vrai paragraphe, sans sa mise en forme, coupé à un mot entier. */
function extrait(page) {
  const paragraphe = corps(page)
    .replace(/^(`{3,})[\s\S]*?^\1/gm, '')
    .split(/\r?\n\s*\r?\n/)
    .map((bloc) => bloc.trim())
    .filter((bloc) => !/^([#>|!:]|[-*+] |\d+\. )/.test(bloc))
    .map((bloc) =>
      bloc
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[*`]|\b_|_\b/g, '')
        // VitePress n'échappe pas les guillemets droits de la description.
        .replace(/"([^"]*)"/g, '« $1 »')
        .replace(/"/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .find((bloc) => bloc.length >= 50 && !bloc.endsWith(':'))
  if (!paragraphe || paragraphe.length <= 155) return paragraphe
  return `${paragraphe.slice(0, 154).replace(/[\s,;:.(]*\s\S*$/, '')}…`
}

export function transformPageData(pageData) {
  const { relativePath: page, frontmatter, title } = pageData
  if (page === '404.md') return

  const sujet = SUJETS.find(([dossier]) => page.startsWith(dossier))?.[1]
  const complet = sujet && !title.toLowerCase().includes(sujet.toLowerCase()) ? `${title} – ${sujet}` : title
  const description = frontmatter.description ?? extrait(page) ?? `Notes de cours en français sur RootDev : ${complet}.`

  return { title: complet, description }
}

const adresse = (page) => `${SITE}/${page.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html')}`

export function transformHead({ page, pageData, title, description }) {
  if (page === '404.md') return []
  if (!estIndexee(page, pageData.frontmatter)) return [['meta', { name: 'robots', content: 'noindex' }]]

  const url = adresse(page)
  const head = [
    ['link', { rel: 'canonical', href: url }],
    ['meta', { property: 'og:type', content: page === 'index.md' ? 'website' : 'article' }],
    ['meta', { property: 'og:site_name', content: 'RootDev' }],
    ['meta', { property: 'og:locale', content: 'fr_FR' }],
    ['meta', { property: 'og:url', content: url }],
    ['meta', { property: 'og:title', content: title }],
    ['meta', { property: 'og:description', content: description }],
    ['meta', { property: 'og:image', content: `${SITE}/partage.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ]
  if (page === 'index.md') {
    const site = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'RootDev',
      alternateName: 'rootdev.fr',
      url,
      description,
      inLanguage: 'fr',
      author: { '@type': 'Person', name: 'Guilyan d’Eurveilher', url: 'https://github.com/guilyandeurv' },
    }
    head.push(['script', { type: 'application/ld+json' }, JSON.stringify(site)])
  }
  return head
}

export const sitemap = {
  hostname: SITE,
  transformItems: (items) =>
    items.filter(({ url }) => {
      const page = url === '' || url.endsWith('/') ? `${url}index.md` : url.replace(/\.html$/, '.md')
      const source = readFileSync(join(CONTENU, page), 'utf8')
      const [, entete = ''] = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source) ?? []
      const champ = (nom) => new RegExp(`^${nom}:\\s*(.+)$`, 'm').exec(entete)?.[1]
      return estIndexee(page, { layout: champ('layout'), description: champ('description') })
    }),
}
