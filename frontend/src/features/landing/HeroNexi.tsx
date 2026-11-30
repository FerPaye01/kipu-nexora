import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Compass } from 'lucide-react'
import { nexiManifest, type NexiManifest } from '@/shared/assets/nexi/nexi-assets'

const SIZES = '(min-width: 1024px) min(36rem, 45vw), (min-width: 640px) 32rem, 28rem'

/** NEXI de cuerpo completo en el Hero: hero-mobile.webp (640) / hero.webp (1024) por srcset; si faltan o fallan, fallback decorativo. */
export function HeroNexi({ manifest = nexiManifest }: { manifest?: NexiManifest }) {
  const reduce = useReducedMotion()
  const [failed, setFailed] = useState(false)
  const src = manifest.hero.src
  const mobile = manifest.heroMobile.src
  const srcSet = src && mobile ? `${mobile} 640w, ${src} 1024w` : undefined
  const showImage = Boolean(src) && !failed
  return (
    <div className="relative mx-auto flex w-full max-w-md flex-col items-center sm:max-w-lg lg:block lg:max-w-none">
      <motion.p
        initial={reduce ? false : { opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : 0.6 }}
        className="z-10 mb-2 max-w-64 self-start rounded-xl rounded-bl-sm bg-surface/90 p-4 text-sm leading-snug text-foreground shadow-soft backdrop-blur lg:absolute lg:bottom-[12%] lg:-left-6 lg:mb-0 lg:max-w-56">
        <span className="block font-semibold text-primary">NEXI</span>
        ¡Hola! Te acompaño a explorar opciones. La decisión es tuya.
      </motion.p>
      <motion.div aria-hidden="true" data-testid="hero-nexi"
        animate={reduce ? undefined : { y: [0, -14, 0] }}
        transition={reduce ? undefined : { duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="relative mx-auto aspect-square w-full max-w-[min(100%,36rem)]">
        {showImage
          ? <img src={src} srcSet={srcSet} sizes={srcSet ? SIZES : undefined} alt="" width={1024} height={1024} decoding="async" fetchPriority="high"
              className="size-full object-contain drop-shadow-2xl" onError={() => setFailed(true)} />
          : (
            <div data-testid="hero-nexi-fallback" className="flex size-full items-center justify-center">
              <div className="relative flex aspect-square w-4/5 items-center justify-center rounded-full bg-gradient-to-br from-secondary via-surface/60 to-brand-accent shadow-soft">
                <div className="absolute inset-6 rounded-full border border-primary/30" />
                <div className="absolute inset-14 rounded-full border border-primary/20" />
                <Compass className="size-24 text-primary" strokeWidth={1.25} />
              </div>
            </div>
          )}
      </motion.div>
    </div>
  )
}
