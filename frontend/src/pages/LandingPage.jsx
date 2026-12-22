import { useState } from 'react'
import Navbar from '../components/Navbar.jsx'
import Hero from '../components/Hero.jsx'
import CapabilityMarquee from '../components/CapabilityMarquee.jsx'
import JourneySection from '../components/JourneySection.jsx'
import AboutSection from '../components/AboutSection.jsx'
import VisualStorySection from '../components/VisualStorySection.jsx'
import RolesSection from '../components/RolesSection.jsx'
import CallToAction from '../components/CallToAction.jsx'
import Footer from '../components/Footer.jsx'
import IntroGate, { INTRO_DELAY, IntroDelay, shouldPlayIntro } from '../components/landing/IntroGate.jsx'

function LandingPage() {
  // The opening gate plays once per visit; the hero waits for it to open.
  const [playIntro] = useState(shouldPlayIntro)
  const [gate, setGate] = useState(playIntro)

  return (
    <IntroDelay.Provider value={playIntro ? INTRO_DELAY : 0}>
      {gate && <IntroGate onDone={() => setGate(false)} />}
      <div className="bg-navy-950">
        <Navbar />
        <Hero />
        <CapabilityMarquee />
        <JourneySection />
        <AboutSection />
        <VisualStorySection />
        <RolesSection />
        <CallToAction />
        <Footer />
      </div>
    </IntroDelay.Provider>
  )
}

export default LandingPage
