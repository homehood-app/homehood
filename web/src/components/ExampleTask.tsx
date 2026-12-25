import { faCircleCheck, faClockRotateLeft } from '@fortawesome/free-solid-svg-icons'
import { useTranslation } from 'react-i18next'
import { Avatar } from './Avatar'
import { Icon } from './Icon'

const TASKS = {
  plants: { person: 'Ana', tone: 'primary' },
  trash: { person: 'Caio', tone: 'muted' },
  laundry: { person: 'Bia', tone: 'accent' },
} as const

/**
 * One of the tasks around the window of the pages before signing in. It is part of the picture,
 * and does nothing. It has two sizes: the big one is for a container at least 630 px wide.
 */
export function ExampleTask({ task }: { task: keyof typeof TASKS }) {
  const { t } = useTranslation()
  const { person, tone } = TASKS[task]
  return (
    <div className="flex shrink-0 items-center gap-2.5 rounded-[14px] border bg-card px-3 py-2.25 text-sm leading-[1.35] whitespace-nowrap text-card-foreground shadow-md @min-[630px]:gap-3 @min-[630px]:rounded-lg @min-[630px]:px-4 @min-[630px]:py-3.5 @min-[630px]:text-[15px]">
      <Avatar
        name={person}
        tone={tone}
        size="sm"
        className="@min-[630px]:size-9 @min-[630px]:text-[15px]"
      />
      <div>
        <p className="font-semibold">{t(`welcome.${task}.name`)}</p>
        <p className="text-xs leading-[1.35] text-muted-foreground @min-[630px]:text-[13px]">
          {t(`welcome.${task}.detail`)}
        </p>
      </div>
      {task === 'trash' && (
        <Icon
          icon={faCircleCheck}
          className="ml-1 size-4.5 text-primary @min-[630px]:ml-0 @min-[630px]:size-5"
        />
      )}
      {task === 'laundry' && (
        <span className="ml-1 flex min-h-6 items-center gap-1.5 rounded-full bg-secondary px-2 text-xs leading-tight font-semibold text-secondary-foreground @min-[630px]:ml-2 @min-[630px]:min-h-6.5 @min-[630px]:px-2.5 @min-[630px]:text-[13px]">
          <Icon icon={faClockRotateLeft} className="size-3" />
          {t('welcome.routine')}
        </span>
      )}
    </div>
  )
}
