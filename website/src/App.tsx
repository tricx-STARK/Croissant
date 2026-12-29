import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { IslandPreview } from './IslandPreview'
import { Icon } from './icons'
import { siteConfig, type FeatureId } from './siteConfig'

function CyclingText({ values }: { values: readonly string[] }) {
  const [index, setIndex] = useState(0)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    const timer = window.setInterval(() => setIndex(i => (i + 1) % values.length), 2800)
    return () => window.clearInterval(timer)
  }, [values.length, reduced])
  return <span className="cycle-window" aria-live="off">
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={index} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        exit={{ y: -14, opacity: 0 }} transition={{ duration: reduced ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}>
        {values[index]}
      </motion.span>
    </AnimatePresence>
  </span>
}

function Brand() {
  return <a href="#top" className="brand" aria-label={siteConfig.ui.homeLabel}>
    <span className="brand-mark"><img src={siteConfig.logo} alt="" /></span>
    <span>{siteConfig.name}</span>
  </a>
}

function FeatureRow({ feature, index, active, onSelect }: {
  feature: typeof siteConfig.features[number]; index: number; active: boolean; onSelect: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  // Rows select the matching island scene as they cross the viewport center.
  const selectRef = useRef(onSelect)
  selectRef.current = onSelect
  useEffect(() => {
    if (!ref.current) return
    const element = ref.current
    let observer: IntersectionObserver | undefined
    const observe = () => {
      observer?.disconnect()
      const compact = window.innerWidth <= 900
      const height = window.innerHeight
      const top = Math.round(height * (compact ? 0.70 : 0.49))
      const bottom = Math.round(height * (compact ? 0.28 : 0.49))
      observer = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting) selectRef.current()
      }, { rootMargin: `-${top}px 0px -${bottom}px 0px`, threshold: 0 })
      observer.observe(element)
    }
    observe()
    window.addEventListener('resize', observe)
    return () => { observer?.disconnect(); window.removeEventListener('resize', observe) }
  }, [])
  return <div ref={ref} className={`feature-row ${active ? 'feature-active' : ''}`}>
    <button type="button" onClick={onSelect} aria-pressed={active}>
      <span className="feature-number">{String(index + 1).padStart(2, '0')}</span>
      <span className="feature-copy"><strong>{feature.title}</strong><span>{feature.description}</span></span>
      <span className="feature-arrow"><Icon name="arrow" size={20} /></span>
    </button>
  </div>
}

function Features() {
  const [active, setActive] = useState<FeatureId>('music')
  const section = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, [0, 0.5, 1], [-12, 0, 12])
  const y = useTransform(scrollYProgress, [0, 1], [8, -8])
  return <section id="features" ref={section} className="features-section">
    <div className="section-heading">
      <div className="eyebrow dark-eyebrow">{siteConfig.featuresIntro.eyebrow}</div>
      <h2>{siteConfig.featuresIntro.title}</h2>
      <p>{siteConfig.featuresIntro.description}</p>
    </div>
    <div className="feature-layout">
      <div className="sticky-scene">
        <motion.div style={reduced ? undefined : { x, y }}>
          <IslandPreview active={active} onSelect={setActive} />
        </motion.div>
        {siteConfig.features.find(f => f.id === active)?.screenshot &&
          <img className="feature-screenshot" src={siteConfig.features.find(f => f.id === active)!.screenshot!} alt="" />}
      </div>
      <div className="feature-list">
        {siteConfig.features.map((feature, index) => <FeatureRow key={feature.id} feature={feature} index={index}
          active={active === feature.id} onSelect={() => setActive(feature.id)} />)}
      </div>
    </div>
    <div className="feature-count"><span>{siteConfig.featureCount}</span><p>{siteConfig.ui.featureCountDescription[0]}<br />{siteConfig.ui.featureCountDescription[1]}</p></div>
  </section>
}

function FAQ() {
  const [open, setOpen] = useState<number | null>(null)
  return <section id="faq" className="faq-section">
    <div className="faq-heading">
      <div className="eyebrow dark-eyebrow">{siteConfig.faq.eyebrow}</div>
      <h2>{siteConfig.faq.title.map(word => <span key={word}><b>{word[0]}</b>{word.slice(1)}</span>)}</h2>
    </div>
    <div className="faq-list">
      {siteConfig.faq.items.map((item, i) => <div className="faq-item" key={item.question}>
        <button type="button" aria-expanded={open === i} aria-controls={`answer-${i}`}
          onClick={() => setOpen(open === i ? null : i)}>
          <span>{item.question}</span><motion.span animate={{ rotate: open === i ? 180 : 0 }}><Icon name="chevron" /></motion.span>
        </button>
        <AnimatePresence initial={false}>
          {open === i && <motion.div id={`answer-${i}`} className="faq-answer"
            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
            <p>{item.answer}</p>
          </motion.div>}
        </AnimatePresence>
      </div>)}
    </div>
  </section>
}

function DownloadDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return <dialog ref={ref} className="download-dialog" onClose={onClose}
    onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="dialog-inner">
      <button className="dialog-close" type="button" onClick={onClose} aria-label={siteConfig.downloadDialog.close}><Icon name="close" /></button>
      <span className="dialog-icon"><Icon name="download" size={22} /></span>
      <h2>{siteConfig.downloadDialog.title}</h2>
      <p>{siteConfig.downloadDialog.description}</p>
      <div className="download-list">{siteConfig.downloads.map(d =>
        d.url ? <a href={d.url} className="download-option" key={d.name}>
          <span><strong>{d.name}</strong><small>{d.detail}</small></span><Icon name="download" />
        </a> : <div className="download-option unavailable" key={d.name}>
          <span><strong>{d.name}</strong><small>{d.detail}</small></span><em>{siteConfig.downloadDialog.unavailable}</em>
        </div>)}</div>
      {siteConfig.repositoryUrl && <a className="dialog-repo" href={siteConfig.repositoryUrl}><Icon name="github" size={17} />{siteConfig.ui.repositoryLink}</a>}
    </div>
  </dialog>
}

export function App() {
  const [heroFeature, setHeroFeature] = useState<FeatureId>('music')
  const [downloadOpen, setDownloadOpen] = useState(false)
  const [showQuickNav, setShowQuickNav] = useState(false)
  const reduced = useReducedMotion()
  useEffect(() => {
    const update = () => setShowQuickNav(window.scrollY > window.innerHeight * 0.65)
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return <div id="top" className="site">
    <header className="site-header">
      <Brand />
      <nav className="header-nav" aria-label={siteConfig.ui.navigationLabel}>
        {siteConfig.navigation.map(n => <a href={n.href} key={n.href}>{n.label}</a>)}
        {siteConfig.repositoryUrl && <a className="nav-github" href={siteConfig.repositoryUrl} aria-label={siteConfig.ui.githubLabel}><Icon name="github" size={19} /></a>}
        <button type="button" className="header-download" onClick={() => setDownloadOpen(true)}>{siteConfig.hero.download}<Icon name="arrow" size={15} /></button>
      </nav>
    </header>
    <main>
      <section className="hero">
        <div className="hero-intro">
          <motion.div className="eyebrow hero-eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
            <span className="eyebrow-line" />{siteConfig.hero.eyebrow}<span className="eyebrow-line" />
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}>
            {siteConfig.tagline}
          </motion.h1>
          <p>{siteConfig.description}</p>
        </div>
        {siteConfig.heroScreenshot
          ? <img className="hero-screenshot" src={siteConfig.heroScreenshot} alt="Croissant Dynamic Island" />
          : <div className="hero-preview"><IslandPreview active={heroFeature} onSelect={setHeroFeature} hero /></div>}
        <div className="hero-bottom">
          <div className="hero-actions">
            <a className="primary-button" href="#features">{siteConfig.hero.primary}<Icon name="arrow" size={17} /></a>
            <button className="secondary-button" type="button" onClick={() => setDownloadOpen(true)}><Icon name="download" size={17} />{siteConfig.hero.download}</button>
          </div>
          <div className="rotating-lines">
            <div>{siteConfig.hero.platformLabel} <span className="dash">—</span> <CyclingText values={siteConfig.platforms} /></div>
            <div><CyclingText values={siteConfig.creditPhrases} /> <span className="dash">—</span> <strong>{siteConfig.creditName}</strong></div>
          </div>
        </div>
      </section>
      <Features />
      <FAQ />
      <section className="github-section">
        <div className="github-copy">
          <div className="eyebrow">{siteConfig.github.eyebrow}</div>
          <h2>{siteConfig.github.title}</h2>
          <p>{siteConfig.github.description}</p>
        </div>
        {siteConfig.repositoryUrl && <a className="github-badge" href={siteConfig.repositoryUrl} target="_blank" rel="noreferrer">
          <Icon name="github" size={22} /><span>{siteConfig.github.badge}</span><Icon name="arrow" size={16} />
        </a>}
      </section>
    </main>
    <footer><Brand /><span>{siteConfig.footer}</span><a href={siteConfig.upstreamUrl} target="_blank" rel="noreferrer">{siteConfig.creditName} <Icon name="arrow" size={14} /></a></footer>
    <AnimatePresence>
      {showQuickNav && <div className="floating-nav-wrap">
        <motion.nav className="floating-nav flex items-center" aria-label={siteConfig.ui.floatingNavigationLabel}
          initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
          transition={{ duration: reduced ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}>
          <a href="#top" className="floating-brand" aria-label={siteConfig.ui.homeLabel}><img src={siteConfig.logo} alt="" /></a>
          {siteConfig.navigation.map(n => <a href={n.href} key={n.href}>{n.label}</a>)}
          {siteConfig.repositoryUrl && <a href={siteConfig.repositoryUrl} aria-label={siteConfig.ui.githubLabel}><Icon name="github" size={18} /></a>}
          <button type="button" onClick={() => setDownloadOpen(true)}>{siteConfig.hero.download}</button>
        </motion.nav>
      </div>}
    </AnimatePresence>
    <DownloadDialog open={downloadOpen} onClose={() => setDownloadOpen(false)} />
  </div>
}
