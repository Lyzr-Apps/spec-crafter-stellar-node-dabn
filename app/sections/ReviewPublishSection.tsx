'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { HiOutlineDocumentText, HiOutlineCloudArrowUp, HiOutlineChevronDown, HiOutlineCheckCircle, HiOutlineExclamationTriangle, HiOutlineLink, HiOutlineUserGroup, HiOutlineClipboardDocumentCheck, HiOutlinePaintBrush, HiOutlineWrenchScrewdriver, HiOutlinePuzzlePiece } from 'react-icons/hi2'
import { FaGithub, FaBookOpen } from 'react-icons/fa'
import { FiLoader } from 'react-icons/fi'

interface Specification {
  title: string
  overview: string
  user_stories: Array<{ persona: string; story: string; priority: string }>
  acceptance_criteria: Array<{ criterion: string; edge_cases: string[] }>
  design_ux_requirements: string[]
  technical_notes: string[]
  dependencies: string[]
}

interface PublishResult {
  publish_status: string
  notion?: { status?: string; page_url?: string; page_title?: string }
  github?: { status?: string; commit_url?: string; repository?: string; file_path?: string; commit_message?: string }
  message?: string
  version?: string
}

interface ReviewPublishProps {
  specification: Specification | null
  onPublish: (settings: PublishSettings) => void
  publishLoading: boolean
  publishResult: PublishResult | null
  publishError: string | null
  defaultSettings: {
    notionDefaultPage: string
    githubDefaultRepo: string
    githubDefaultBranch: string
    versionScheme: string
  }
}

interface PublishSettings {
  versionTag: string
  notionPageName: string
  githubRepo: string
  githubFilePath: string
  commitMessage: string
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{line.slice(2)}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{line.replace(/^\d+\.\s/, '')}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{line}</p>
      })}
    </div>
  )
}

const PRIORITY_COLORS: Record<string, string> = {
  high: 'bg-red-50 text-red-700 border-red-200',
  medium: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  low: 'bg-blue-50 text-blue-700 border-blue-200',
}

export default function ReviewPublishSection({ specification, onPublish, publishLoading, publishResult, publishError, defaultSettings }: ReviewPublishProps) {
  const [publishOpen, setPublishOpen] = useState(false)
  const [formData, setFormData] = useState<PublishSettings>({
    versionTag: defaultSettings?.versionScheme ?? 'v1.0.0',
    notionPageName: defaultSettings?.notionDefaultPage ?? '',
    githubRepo: defaultSettings?.githubDefaultRepo ?? '',
    githubFilePath: `specs/${(specification?.title ?? 'spec').toLowerCase().replace(/\s+/g, '-')}.md`,
    commitMessage: `Add spec: ${specification?.title ?? 'untitled'}`,
  })

  if (!specification) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
            <HiOutlineDocumentText className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-sm font-semibold text-foreground mb-1">No specification to review</h3>
          <p className="text-xs text-muted-foreground">Generate a spec from the Workspace first</p>
        </div>
      </div>
    )
  }

  const publishStatus = publishResult?.publish_status ?? ''
  const isPublished = publishStatus === 'published'

  return (
    <div className="flex flex-col h-full">
      <div className="p-6 pb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Review & Publish</h2>
          <p className="text-xs text-muted-foreground mt-1">Review the specification and publish to Notion and GitHub</p>
        </div>
        <div className="flex items-center gap-2">
          {publishStatus === '' && <Badge variant="secondary" className="text-xs bg-muted text-muted-foreground">Draft</Badge>}
          {publishStatus === 'publishing' && <Badge variant="secondary" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">Publishing...</Badge>}
          {isPublished && <Badge variant="secondary" className="text-xs bg-green-50 text-green-700 border-green-200">Published</Badge>}
          {publishStatus === 'failed' && <Badge variant="secondary" className="text-xs bg-red-50 text-red-700 border-red-200">Failed</Badge>}
        </div>
      </div>

      <ScrollArea className="flex-1 px-6 pb-6">
        <div className="max-w-3xl mx-auto space-y-4">
          {/* Full Spec Document */}
          <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold text-foreground mb-3">{specification?.title ?? 'Untitled'}</h2>
              <div className="text-sm text-muted-foreground leading-relaxed mb-4">
                {renderMarkdown(specification?.overview ?? '')}
              </div>

              {/* User Stories */}
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <HiOutlineUserGroup className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-foreground">User Stories</h3>
                </div>
                <div className="space-y-2">
                  {(Array.isArray(specification?.user_stories) ? specification.user_stories : []).map((story, i) => (
                    <div key={i} className="rounded-lg bg-muted/30 border border-border/40 p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="secondary" className="text-[10px]">{story?.persona ?? 'Unknown'}</Badge>
                        <Badge variant="outline" className={`text-[10px] ${PRIORITY_COLORS[(story?.priority ?? '').toLowerCase()] ?? ''}`}>{story?.priority ?? ''}</Badge>
                      </div>
                      <p className="text-sm text-foreground">{story?.story ?? ''}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Acceptance Criteria */}
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <HiOutlineClipboardDocumentCheck className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-foreground">Acceptance Criteria</h3>
                </div>
                <div className="space-y-2">
                  {(Array.isArray(specification?.acceptance_criteria) ? specification.acceptance_criteria : []).map((ac, i) => (
                    <div key={i} className="rounded-lg bg-muted/30 border border-border/40 p-3">
                      <p className="text-sm font-medium text-foreground mb-1">{ac?.criterion ?? ''}</p>
                      {Array.isArray(ac?.edge_cases) && ac.edge_cases.length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {ac.edge_cases.map((ec, j) => (
                            <p key={j} className="text-xs text-muted-foreground pl-3">-- {ec}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Design/UX */}
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <HiOutlinePaintBrush className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-foreground">Design / UX Requirements</h3>
                </div>
                <ul className="space-y-1">
                  {(Array.isArray(specification?.design_ux_requirements) ? specification.design_ux_requirements : []).map((req, i) => (
                    <li key={i} className="text-sm text-foreground pl-3">-- {req}</li>
                  ))}
                </ul>
              </div>

              {/* Technical Notes */}
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <HiOutlineWrenchScrewdriver className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-foreground">Technical Notes</h3>
                </div>
                <ul className="space-y-1">
                  {(Array.isArray(specification?.technical_notes) ? specification.technical_notes : []).map((note, i) => (
                    <li key={i} className="text-sm text-foreground pl-3">-- {note}</li>
                  ))}
                </ul>
              </div>

              {/* Dependencies */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <HiOutlinePuzzlePiece className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-foreground">Dependencies</h3>
                </div>
                <ul className="space-y-1">
                  {(Array.isArray(specification?.dependencies) ? specification.dependencies : []).map((dep, i) => (
                    <li key={i} className="text-sm text-foreground pl-3">-- {dep}</li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Publish Settings */}
          <Collapsible open={publishOpen} onOpenChange={setPublishOpen}>
            <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <HiOutlineCloudArrowUp className="h-4 w-4 text-muted-foreground" />
                      <CardTitle className="text-sm font-semibold">Publish Settings</CardTitle>
                    </div>
                    <HiOutlineChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${publishOpen ? 'rotate-180' : ''}`} />
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="pt-0 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="versionTag" className="text-xs font-medium">Version Tag</Label>
                    <Input
                      id="versionTag"
                      placeholder="v1.0.0"
                      value={formData.versionTag}
                      onChange={(e) => setFormData(prev => ({ ...prev, versionTag: e.target.value }))}
                      className="h-9 text-sm"
                    />
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <FaBookOpen className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-semibold text-foreground">Notion</span>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notionPage" className="text-xs font-medium">Page Name</Label>
                      <Input
                        id="notionPage"
                        placeholder="Product Specs"
                        value={formData.notionPageName}
                        onChange={(e) => setFormData(prev => ({ ...prev, notionPageName: e.target.value }))}
                        className="h-9 text-sm"
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <FaGithub className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-semibold text-foreground">GitHub</span>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="ghRepo" className="text-xs font-medium">Repository</Label>
                      <Input
                        id="ghRepo"
                        placeholder="org/product-specs"
                        value={formData.githubRepo}
                        onChange={(e) => setFormData(prev => ({ ...prev, githubRepo: e.target.value }))}
                        className="h-9 text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="ghFilePath" className="text-xs font-medium">File Path</Label>
                      <Input
                        id="ghFilePath"
                        placeholder="specs/my-spec.md"
                        value={formData.githubFilePath}
                        onChange={(e) => setFormData(prev => ({ ...prev, githubFilePath: e.target.value }))}
                        className="h-9 text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="commitMsg" className="text-xs font-medium">Commit Message</Label>
                      <Input
                        id="commitMsg"
                        placeholder="Add specification for..."
                        value={formData.commitMessage}
                        onChange={(e) => setFormData(prev => ({ ...prev, commitMessage: e.target.value }))}
                        className="h-9 text-sm"
                      />
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>

          {/* Publish Button */}
          <Button
            onClick={() => onPublish(formData)}
            disabled={publishLoading}
            className="w-full font-medium h-11"
          >
            {publishLoading ? (
              <><FiLoader className="mr-2 h-4 w-4 animate-spin" /> Publishing to Notion and GitHub...</>
            ) : (
              <><HiOutlineCloudArrowUp className="mr-2 h-4 w-4" /> Publish Spec</>
            )}
          </Button>

          {/* Publish Error */}
          {publishError && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-start gap-2">
              <HiOutlineExclamationTriangle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-red-700">Publishing failed</p>
                <p className="text-xs text-red-600 mt-0.5">{publishError}</p>
              </div>
            </div>
          )}

          {/* Publish Success */}
          {isPublished && publishResult && (
            <Card className="bg-green-50/50 border-green-200 shadow-md">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <HiOutlineCheckCircle className="h-5 w-5 text-green-600" />
                  <h3 className="text-sm font-semibold text-green-800">Published Successfully</h3>
                  {publishResult?.version && (
                    <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">{publishResult.version}</Badge>
                  )}
                </div>
                {publishResult?.message && (
                  <p className="text-xs text-green-700">{publishResult.message}</p>
                )}
                <div className="space-y-3">
                  {publishResult?.notion?.page_url && (
                    <div className="flex items-center gap-2 bg-white/60 rounded-lg p-3 border border-green-200">
                      <FaBookOpen className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground">{publishResult.notion?.page_title ?? 'Notion Page'}</p>
                        <p className="text-[11px] text-muted-foreground">Status: {publishResult.notion?.status ?? 'unknown'}</p>
                      </div>
                      <a href={publishResult.notion.page_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1">
                        <HiOutlineLink className="h-3 w-3" /> Open
                      </a>
                    </div>
                  )}
                  {publishResult?.github?.commit_url && (
                    <div className="flex items-center gap-2 bg-white/60 rounded-lg p-3 border border-green-200">
                      <FaGithub className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground">{publishResult.github?.repository ?? 'Repository'}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{publishResult.github?.file_path ?? ''} -- {publishResult.github?.commit_message ?? ''}</p>
                      </div>
                      <a href={publishResult.github.commit_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1">
                        <HiOutlineLink className="h-3 w-3" /> Open
                      </a>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
