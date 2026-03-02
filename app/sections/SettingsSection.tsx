'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { HiOutlineLink, HiOutlineCog6Tooth } from 'react-icons/hi2'
import { FaGithub, FaBookOpen } from 'react-icons/fa'

interface SettingsProps {
  settings: {
    notionDefaultPage: string
    githubDefaultRepo: string
    githubDefaultBranch: string
    includeSections: {
      userStories: boolean
      acceptanceCriteria: boolean
      designUx: boolean
      technicalNotes: boolean
      dependencies: boolean
    }
    versionScheme: string
  }
  onSettingsChange: (settings: SettingsProps['settings']) => void
}

export default function SettingsSection({ settings, onSettingsChange }: SettingsProps) {
  const [localSettings, setLocalSettings] = useState(settings)

  const updateSetting = <K extends keyof typeof localSettings>(key: K, value: (typeof localSettings)[K]) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }))
  }

  const updateSectionToggle = (key: keyof typeof localSettings.includeSections, value: boolean) => {
    setLocalSettings(prev => ({
      ...prev,
      includeSections: { ...prev.includeSections, [key]: value }
    }))
  }

  const handleSave = () => {
    onSettingsChange(localSettings)
  }

  return (
    <div className="max-w-2xl mx-auto p-8 space-y-6">
      <div className="mb-2">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Settings</h2>
        <p className="text-sm text-muted-foreground mt-1">Configure integrations and spec templates</p>
      </div>

      <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <FaBookOpen className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm font-semibold">Notion Connection</CardTitle>
          </div>
          <CardDescription className="text-xs">Default workspace settings for Notion publishing</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="secondary" className="text-xs bg-green-50 text-green-700 border-green-200">Connected</Badge>
            <span className="text-xs text-muted-foreground">Via Documentation Publisher Agent</span>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notionPage" className="text-xs font-medium">Default Page Name</Label>
            <Input
              id="notionPage"
              placeholder="Product Specs"
              value={localSettings.notionDefaultPage}
              onChange={(e) => updateSetting('notionDefaultPage', e.target.value)}
              className="h-9 text-sm"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <FaGithub className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm font-semibold">GitHub Connection</CardTitle>
          </div>
          <CardDescription className="text-xs">Default repository settings for spec versioning</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="secondary" className="text-xs bg-green-50 text-green-700 border-green-200">Connected</Badge>
            <span className="text-xs text-muted-foreground">Via Documentation Publisher Agent</span>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ghRepo" className="text-xs font-medium">Default Repository</Label>
            <Input
              id="ghRepo"
              placeholder="org/product-specs"
              value={localSettings.githubDefaultRepo}
              onChange={(e) => updateSetting('githubDefaultRepo', e.target.value)}
              className="h-9 text-sm"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ghBranch" className="text-xs font-medium">Default Branch</Label>
            <Input
              id="ghBranch"
              placeholder="main"
              value={localSettings.githubDefaultBranch}
              onChange={(e) => updateSetting('githubDefaultBranch', e.target.value)}
              className="h-9 text-sm"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <HiOutlineCog6Tooth className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm font-semibold">Spec Template Preferences</CardTitle>
          </div>
          <CardDescription className="text-xs">Choose which sections to include in generated specifications</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {[
            { key: 'userStories' as const, label: 'User Stories' },
            { key: 'acceptanceCriteria' as const, label: 'Acceptance Criteria' },
            { key: 'designUx' as const, label: 'Design / UX Requirements' },
            { key: 'technicalNotes' as const, label: 'Technical Notes' },
            { key: 'dependencies' as const, label: 'Dependencies' },
          ].map((section) => (
            <div key={section.key} className="flex items-center justify-between">
              <Label htmlFor={section.key} className="text-sm font-normal">{section.label}</Label>
              <Switch
                id={section.key}
                checked={localSettings.includeSections[section.key]}
                onCheckedChange={(checked) => updateSectionToggle(section.key, checked)}
              />
            </div>
          ))}

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="versionScheme" className="text-xs font-medium">Version Numbering Scheme</Label>
            <Input
              id="versionScheme"
              placeholder="v1.0.0"
              value={localSettings.versionScheme}
              onChange={(e) => updateSetting('versionScheme', e.target.value)}
              className="h-9 text-sm"
            />
            <p className="text-xs text-muted-foreground">Format used for spec versioning (e.g., v1.0.0, 1.0, etc.)</p>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button onClick={handleSave} className="font-medium">
          <HiOutlineLink className="h-4 w-4 mr-2" />
          Save Settings
        </Button>
        <span className="text-xs text-muted-foreground">Settings are saved to your browser</span>
      </div>
    </div>
  )
}
