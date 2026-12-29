import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Icon, type IconName } from './icons'
import { siteConfig, type FeatureId } from './siteConfig'

const spring = { type: 'spring' as const, stiffness: 310, damping: 30, mass: 0.8 }

function TapCue({ cueKey }: { cueKey: string | number }) {
  const reduced = useReducedMotion()
  return <motion.span key={cueKey} aria-hidden="true" className="tap-cue"
    initial={reduced ? false : { scale: 0.45, opacity: 0.8 }}
    animate={reduced ? { opacity: 0 } : { scale: 1.7, opacity: 0 }}
    transition={{ duration: 0.85, ease: 'easeOut' }} />
}

function Wave({ active }: { active: boolean }) {
  return <span className={`wave ${active ? 'wave-active' : ''}`} aria-hidden="true">
    {[0, 1, 2, 3, 4, 5, 6].map(i => <i key={i} style={{ animationDelay: `${i * -0.13}s` }} />)}
  </span>
}

export function IslandPreview({ active, onSelect, hero = false }: {
  active: FeatureId; onSelect: (id: FeatureId) => void; hero?: boolean
}) {
  const [playing, setPlaying] = useState(true)
  const [track, setTrack] = useState(0)
  const [progress, setProgress] = useState(38)
  const [levels, setLevels] = useState([72, 48, 85])
  const [clip, setClip] = useState(0)
  const [copied, setCopied] = useState(false)
  const [day, setDay] = useState(0)
  const [captureMode, setCaptureMode] = useState(0)
  const [captured, setCaptured] = useState(false)
  const [timer, setTimer] = useState(siteConfig.demo.timerSeconds as number)
  const [running, setRunning] = useState(false)
  const [cue, setCue] = useState(0)
  const feature = siteConfig.features.find(f => f.id === active)!
  const tap = () => setCue(c => c + 1)

  useEffect(() => {
    if (!playing || active !== 'music') return
    const interval = window.setInterval(() => setProgress(p => (p >= 100 ? 0 : p + 0.5)), 1000)
    return () => window.clearInterval(interval)
  }, [playing, active])
  useEffect(() => {
    if (!running) return
    const interval = window.setInterval(() => setTimer(t => Math.max(0, t - 1)), 1000)
    return () => window.clearInterval(interval)
  }, [running])
  useEffect(() => { if (timer === 0) setRunning(false) }, [timer])

  async function copyClip() {
    tap()
    try {
      await navigator.clipboard.writeText(siteConfig.demo.clips[clip])
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const smallButton = (label: string, icon: IconName, action: () => void, highlight = false) =>
    <button type="button" className={`island-button ${highlight ? 'highlighted' : ''}`} aria-label={label}
      onClick={() => { tap(); action() }}>
      <Icon name={icon} size={17} />
      {highlight && <TapCue cueKey={cue} />}
    </button>

  return <div className={`island-scene ${hero ? 'hero-scene' : ''}`} style={{ '--accent': feature.accent } as React.CSSProperties}>
    <div className="scene-orbit orbit-one" /><div className="scene-orbit orbit-two" />
    <div className="scene-topline"><span><i className="live-dot" /> {siteConfig.ui.livePreview}</span><span>{siteConfig.ui.interactive}</span></div>
    <div className="island-position">
      <motion.div className="island" layout transition={spring}>
        <div className="island-header">
          <span className="island-symbol"><Icon name={active} size={19} /><TapCue cueKey={`${active}-${cue}`} /></span>
          <span className="island-title">{feature.title}</span>
          {active === 'music' ? <Wave active={playing} /> : <span className="island-status" />}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={active} className="island-content"
            initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.2 }}>
            {active === 'music' && <>
              <div className="track-row">
                <div className="album-art"><span /><span /><span /></div>
                <div className="track-info"><strong>{siteConfig.demo.tracks[track]}</strong><small>{siteConfig.demo.artist}</small></div>
                <div className="transport">
                  {smallButton(siteConfig.ui.previousTrack, 'prev', () => { setTrack(t => (t + siteConfig.demo.tracks.length - 1) % siteConfig.demo.tracks.length); setProgress(0) })}
                  {smallButton(playing ? siteConfig.ui.pausePreview : siteConfig.ui.playPreview, playing ? 'pause' : 'play', () => setPlaying(!playing), true)}
                  {smallButton(siteConfig.ui.nextTrack, 'next', () => { setTrack(t => (t + 1) % siteConfig.demo.tracks.length); setProgress(0) })}
                </div>
              </div>
              <input className="progress-range" aria-label={siteConfig.ui.playbackPosition} type="range" min="0" max="100" step="0.5"
                value={progress} onChange={e => setProgress(Number(e.target.value))}
                style={{ '--fill': `${progress}%` } as React.CSSProperties} />
            </>}
            {active === 'mixer' && <div className="mixer-controls">
              {siteConfig.demo.apps.map((app, i) => <label key={app} className="mix-row">
                <span>{app}</span><input type="range" min="0" max="100" value={levels[i]}
                  onChange={e => { setLevels(v => v.map((n, j) => i === j ? Number(e.target.value) : n)); tap() }}
                  style={{ '--fill': `${levels[i]}%` } as React.CSSProperties} />
                <small>{levels[i]}%</small>
              </label>)}
            </div>}
            {active === 'clipboard' && <div className="clip-controls">
              {siteConfig.demo.clips.map((item, i) => <button type="button" key={item}
                className={`clip-item ${clip === i ? 'selected' : ''}`} onClick={() => { setClip(i); setCopied(false); tap() }}>
                <Icon name="text" size={15} />{item}{clip === i && <TapCue cueKey={cue} />}
              </button>)}
              <button type="button" className="mini-action" onClick={copyClip}><Icon name={copied ? 'check' : 'copy'} size={15} />{copied ? siteConfig.ui.copied : siteConfig.ui.copySelected}</button>
            </div>}
            {active === 'calendar' && <div className="calendar-controls">
              <div><small>{siteConfig.ui.day} {day + 1} {siteConfig.ui.of} {siteConfig.demo.events.length}</small><strong>{siteConfig.demo.events[day]}</strong></div>
              <div className="transport">{smallButton(siteConfig.ui.previousDay, 'prev', () => setDay((day + 1) % siteConfig.demo.events.length))}
                {smallButton(siteConfig.ui.nextDay, 'next', () => setDay((day + 1) % siteConfig.demo.events.length), true)}</div>
            </div>}
            {active === 'capture' && <div className="capture-controls">
              <div className="mode-list">{siteConfig.demo.captureModes.map((mode, i) =>
                <button type="button" className={captureMode === i ? 'selected' : ''} key={mode}
                  onClick={() => { setCaptureMode(i); setCaptured(false); tap() }}>{mode}</button>)}</div>
              <button type="button" className="mini-action" onClick={() => { setCaptured(true); tap() }}>
                <Icon name={captured ? 'check' : 'capture'} size={15} />{captured ? siteConfig.ui.captured : siteConfig.ui.tryCapture}
              </button>
            </div>}
            {active === 'timer' && <div className="calendar-controls">
              <strong className="timer-readout">{String(Math.floor(timer / 60)).padStart(2, '0')}:{String(timer % 60).padStart(2, '0')}</strong>
              <div className="transport">{smallButton(siteConfig.ui.resetTimer, 'prev', () => { setTimer(siteConfig.demo.timerSeconds); setRunning(false) })}
                {smallButton(running ? siteConfig.ui.pauseTimer : siteConfig.ui.startTimer, running ? 'pause' : 'play', () => { if (timer === 0) setTimer(siteConfig.demo.timerSeconds); setRunning(!running) }, true)}</div>
            </div>}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
    <div className="scene-tabs" aria-label={siteConfig.ui.islandNavigationLabel}>
      {siteConfig.features.map(f => <button type="button" key={f.id} aria-pressed={active === f.id}
        className={active === f.id ? 'active' : ''} onClick={() => onSelect(f.id)}>
        <Icon name={f.id} size={16} /><span>{f.title}</span>
      </button>)}
    </div>
    <div className="scene-caption"><span>01 — {String(siteConfig.features.length).padStart(2, '0')}</span><span>{siteConfig.ui.selectTool}</span></div>
  </div>
}
