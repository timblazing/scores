import clsx from 'clsx'
import type { ReactNode } from 'react'
import type { Sky as SkyColors } from '../../shared/sky'
import { Sky } from './Sky'
import { PhoneBar } from './ui'

/**
 * A page's sky and what stands under it, clear of the last pixel. `back` gives phones a back button
 * on the sky, beside one action. A `photo` stands higher: its top is empty. Without a sky the page starts right under the header.
 */
export function PageTop({ sky, back, photo, children, className }: { sky?: SkyColors; back?: { action?: ReactNode }; photo?: boolean; children?: ReactNode; className?: string }) {
  return (
    <>
      {sky && <Sky {...sky} back={!!back} />}
      {back && <PhoneBar>{back.action}</PhoneBar>}
      <div className={clsx(!sky ? 'pt-4 lg:pt-7' : photo ? 'pt-[58px] lg:pt-[78px]' : clsx(back ? 'pt-20' : 'pt-[78px]', 'lg:pt-28'), className)}>{children}</div>
    </>
  )
}
