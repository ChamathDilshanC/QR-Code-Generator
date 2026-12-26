import { useEffect, useRef } from "react"
import "./hero.css"

export function Hero() {
  const heroRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const copyRef = useRef<HTMLDivElement>(null)
  const loaderRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    let dispose: (() => void) | undefined
    const loader = loaderRef.current!
    loader.classList.remove("hide")

    // Three.js is loaded on demand so the generator never waits for it.
    import("./robot-scene")
      .then(({ createRobotScene }) => {
        if (cancelled) return
        dispose = createRobotScene({
          hero: heroRef.current!,
          stage: stageRef.current!,
          copy: copyRef.current!,
          loader,
        })
      })
      .catch((error) => {
        console.warn("3D robot unavailable:", error)
        loader.classList.add("hide")
      })

    return () => {
      cancelled = true
      dispose?.()
    }
  }, [])

  return (
    <section className="hero" ref={heroRef}>
      <div className="hero-stage" ref={stageRef} aria-hidden="true" />
      <div className="hero-loader" ref={loaderRef} aria-hidden="true" />
      <div className="hero-inner">
        <div className="hero-copy" ref={copyRef}>
          <h1 className="reveal d1">
            Introducing a<br />
            Smart QR Generator
          </h1>
          <p className="sub reveal d2">
            Links, socials, WiFi and bulk codes.
            <br />
            Made instantly, right in your browser.
          </p>
          <a className="btn-try reveal d3" href="#generator">
            Start free
          </a>
        </div>
      </div>
    </section>
  )
}
