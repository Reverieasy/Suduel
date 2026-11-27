import { Component, type ErrorInfo, type ReactNode } from 'react'
import '../styles/v3/info.css'

/** V3 / 36 "Let's reset the board." The short error id is logged with the error so a player can quote it. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean; id: string }> {
  state = { failed: false, id: '' }

  static getDerivedStateFromError() {
    const hex = Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0')
    return { failed: true, id: `${hex.slice(0, 4)}-${hex.slice(4)}` }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`SUDUEL could not render this screen. Error id ${this.state.id}.`, error, info.componentStack)
  }

  render() {
    if (this.state.failed) {
      return <div className="info-page status-page" role="alert">
        <div className="status-art art-conflict" aria-hidden="true">{[7, 3, 7, 1, 7, 9, 4, 7, 2].map((d, i) => <i key={i} className={d === 7 ? 'clash' : ''}>{d}</i>)}<b>CONFLICT</b></div>
        <div className="status-copy"><span className="mono-label red">SOMETHING BROKE</span><h1>LET’S RESET<br />THE BOARD.</h1><p>An unexpected error knocked this page over. Reloading usually fixes it. Your account and stats are safe.</p>
          <div className="info-cta"><button className="button button-red" onClick={() => window.location.reload()}>RELOAD PAGE</button><a href="/" className="button button-outline">BACK HOME</a></div>
          <small className="error-id">ERROR ID · {this.state.id}</small></div>
      </div>
    }
    return this.props.children
  }
}
