import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { applyTheme } from '@/app/theme'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { profiles } from '@/data/bank'
import type { Settings as StoredSettings } from '@/db/db'
import { FONT_SIZES, getSettings, stepFontSize, updateSettings } from '@/db/settings'

const THEMES: { value: StoredSettings['theme']; label: string }[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
]

export default function Settings() {
  const [settings, setSettings] = useState<StoredSettings | null>(null)

  useEffect(() => {
    let cancelled = false
    getSettings().then((loaded) => {
      if (!cancelled) setSettings(loaded)
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (!settings) return null

  const change = async (patch: Partial<Omit<StoredSettings, 'key'>>) => {
    setSettings(await updateSettings(patch))
  }
  const changeTheme = async (theme: StoredSettings['theme']) => {
    await change({ theme })
    applyTheme(theme)
  }
  const fontSize = settings.font_size
  const profileId = profiles.some((p) => p.id === settings.active_profile_id)
    ? settings.active_profile_id
    : profiles[0].id

  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Configurações</h1>
        <Link to="/" className="flex min-h-12 items-center underline">
          Início
        </Link>
      </header>

      <section className="flex flex-col gap-2">
        <Label htmlFor="profile">Perfil de prova</Label>
        <Select value={profileId} onValueChange={(id) => change({ active_profile_id: id })}>
          <SelectTrigger id="profile" className="h-12 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {profiles.map((profile) => (
              <SelectItem key={profile.id} value={profile.id}>
                {profile.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </section>

      <section className="flex flex-col gap-2">
        <h2 id="theme-label" className="text-sm font-medium">
          Tema
        </h2>
        <RadioGroup
          aria-labelledby="theme-label"
          value={settings.theme}
          onValueChange={(value) => changeTheme(value as StoredSettings['theme'])}
        >
          {THEMES.map((theme) => (
            <div key={theme.value} className="flex min-h-12 items-center gap-3">
              <RadioGroupItem value={theme.value} id={`theme-${theme.value}`} />
              <Label htmlFor={`theme-${theme.value}`}>{theme.label}</Label>
            </div>
          ))}
        </RadioGroup>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">Tamanho da fonte</h2>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="size-12"
            disabled={fontSize <= FONT_SIZES[0]}
            onClick={() => change({ font_size: stepFontSize(fontSize, -1) })}
          >
            A−
          </Button>
          <span aria-label="Tamanho atual" className="min-w-12 text-center">
            {fontSize} px
          </span>
          <Button
            variant="outline"
            className="size-12"
            disabled={fontSize >= FONT_SIZES[FONT_SIZES.length - 1]}
            onClick={() => change({ font_size: stepFontSize(fontSize, 1) })}
          >
            A+
          </Button>
        </div>
      </section>

      <section className="flex min-h-12 items-center justify-between gap-3">
        <Label htmlFor="official-only">Usar só questões oficiais</Label>
        <Switch
          id="official-only"
          checked={settings.official_only}
          onCheckedChange={(official_only) => change({ official_only })}
        />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Backup</h2>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Apagar histórico</h2>
      </section>
    </main>
  )
}
