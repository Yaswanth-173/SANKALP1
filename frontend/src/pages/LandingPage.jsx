import Navbar from '../components/Navbar.jsx'
import Hero from '../components/Hero.jsx'
import CapabilityMarquee from '../components/CapabilityMarquee.jsx'
import JourneySection from '../components/JourneySection.jsx'
import AboutSection from '../components/AboutSection.jsx'
import VisualStorySection from '../components/VisualStorySection.jsx'
import RolesSection from '../components/RolesSection.jsx'
import CallToAction from '../components/CallToAction.jsx'
import Footer from '../components/Footer.jsx'

function LandingPage() {
  return (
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
  )
}

export default LandingPage
