'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import Sidebar from './sections/Sidebar'
import type { ActiveView } from './sections/Sidebar'
import WorkspaceSection from './sections/WorkspaceSection'
import ReviewPublishSection from './sections/ReviewPublishSection'
import SpecHistorySection from './sections/SpecHistorySection'
import SettingsSection from './sections/SettingsSection'

// --- Agent IDs ---
const SPEC_ORCHESTRATOR_ID = '69a55276197f493b18f1ab32'
const DOC_PUBLISHER_ID = '69a55289f769d78fca6eb1ae'

const AGENTS = [
  { id: SPEC_ORCHESTRATOR_ID, name: 'Spec Orchestrator', purpose: 'Coordinates requirements gathering and spec writing' },
  { id: '69a55253cbef6f6e657b7eb2', name: 'Requirements Gatherer', purpose: 'Asks clarifying questions about the feature' },
  { id: '69a55253059a4ee7c52aac74', name: 'Spec Writer', purpose: 'Writes structured specifications' },
  { id: DOC_PUBLISHER_ID, name: 'Documentation Publisher', purpose: 'Publishes specs to Notion and GitHub' },
]

// --- Types ---
interface Specification {
  title: string
  overview: string
  user_stories: Array<{ persona: string; story: string; priority: string }>
  acceptance_criteria: Array<{ criterion: string; edge_cases: string[] }>
  design_ux_requirements: string[]
  technical_notes: string[]
  dependencies: string[]
}

interface ConversationMessage {
  role: string
  content: string
}

interface SpecHistoryItem {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  status: 'draft' | 'published'
  version: string
  specification: Specification
}

interface PublishResult {
  publish_status: string
  notion?: { status?: string; page_url?: string; page_title?: string }
  github?: { status?: string; commit_url?: string; repository?: string; file_path?: string; commit_message?: string }
  message?: string
  version?: string
}

interface SettingsData {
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

// --- Safe response parser ---
function parseAgentResponse<T>(result: any): T | null {
  try {
    let data = result?.response?.result
    if (!data) data = result?.response
    if (!data) return null
    if (typeof data === 'string') {
      try { data = JSON.parse(data) } catch { return null }
    }
    if (data?.result && typeof data.result === 'object') {
      data = data.result
    }
    return data as T
  } catch {
    return null
  }
}

// --- ErrorBoundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Default settings ---
const DEFAULT_SETTINGS: SettingsData = {
  notionDefaultPage: '',
  githubDefaultRepo: '',
  githubDefaultBranch: 'main',
  includeSections: {
    userStories: true,
    acceptanceCriteria: true,
    designUx: true,
    technicalNotes: true,
    dependencies: true,
  },
  versionScheme: 'v1.0.0',
}

// --- Main Page ---
export default function Page() {
  const [activeView, setActiveView] = useState<ActiveView>('workspace')
  const [showSample, setShowSample] = useState(false)

  const [specification, setSpecification] = useState<Specification | null>(null)
  const [conversation, setConversation] = useState<ConversationMessage[]>([])
  const [agentStatus, setAgentStatus] = useState('')
  const [agentMessage, setAgentMessage] = useState('')
  const [sessionId, setSessionId] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const [publishLoading, setPublishLoading] = useState(false)
  const [publishResult, setPublishResult] = useState<PublishResult | null>(null)
  const [publishError, setPublishError] = useState<string | null>(null)

  const [specHistory, setSpecHistory] = useState<SpecHistoryItem[]>([])
  const [settings, setSettings] = useState<SettingsData>(DEFAULT_SETTINGS)

  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem('speccraft-history')
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory)
        if (Array.isArray(parsed)) setSpecHistory(parsed)
      }
      const savedSettings = localStorage.getItem('speccraft-settings')
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings)
        if (parsed && typeof parsed === 'object') setSettings({ ...DEFAULT_SETTINGS, ...parsed })
      }
    } catch { /* ignore */ }
  }, [])

  const saveHistory = useCallback((history: SpecHistoryItem[]) => {
    setSpecHistory(history)
    try { localStorage.setItem('speccraft-history', JSON.stringify(history)) } catch { /* ignore */ }
  }, [])

  const handleSettingsChange = useCallback((newSettings: SettingsData) => {
    setSettings(newSettings)
    try { localStorage.setItem('speccraft-settings', JSON.stringify(newSettings)) } catch { /* ignore */ }
  }, [])

  // Process orchestrator response - defined before handlers that use it
  const processOrchestratorResponse = useCallback((data: any, currentHistory: SpecHistoryItem[], versionScheme: string) => {
    const status = data?.status ?? ''
    setAgentStatus(status)
    setAgentMessage(data?.message ?? '')

    if (Array.isArray(data?.conversation)) {
      setConversation(data.conversation)
    } else if (data?.message) {
      setConversation(prev => [...prev, { role: 'assistant', content: data.message }])
    }

    const spec = data?.specification
    if (spec && spec.title) {
      const parsedSpec: Specification = {
        title: spec.title ?? '',
        overview: spec.overview ?? '',
        user_stories: Array.isArray(spec.user_stories) ? spec.user_stories : [],
        acceptance_criteria: Array.isArray(spec.acceptance_criteria) ? spec.acceptance_criteria : [],
        design_ux_requirements: Array.isArray(spec.design_ux_requirements) ? spec.design_ux_requirements : [],
        technical_notes: Array.isArray(spec.technical_notes) ? spec.technical_notes : [],
        dependencies: Array.isArray(spec.dependencies) ? spec.dependencies : [],
      }
      setSpecification(parsedSpec)

      if (status === 'complete' || status === 'needs_refinement') {
        const now = new Date().toISOString()
        const newItem: SpecHistoryItem = {
          id: crypto.randomUUID(),
          title: parsedSpec.title,
          createdAt: now,
          updatedAt: now,
          status: 'draft',
          version: versionScheme,
          specification: parsedSpec,
        }
        saveHistory([newItem, ...currentHistory])
      }
    }
  }, [saveHistory])

  const handleGenerateSpec = useCallback(async (idea: string) => {
    setLoading(true)
    setError(null)
    setSpecification(null)
    setPublishResult(null)
    setPublishError(null)
    setAgentStatus('gathering_requirements')
    setAgentMessage('')

    const newSessionId = crypto.randomUUID()
    setSessionId(newSessionId)
    setConversation([{ role: 'user', content: idea }])
    setActiveAgentId(SPEC_ORCHESTRATOR_ID)

    try {
      const result = await callAIAgent(idea, SPEC_ORCHESTRATOR_ID, { session_id: newSessionId })
      setActiveAgentId(null)

      if (!result.success) {
        setError(result.error ?? 'Failed to generate specification. Please try again.')
        setLoading(false)
        return
      }

      const data = parseAgentResponse<any>(result)
      if (!data) {
        setError('Unable to parse response. Please try again.')
        setLoading(false)
        return
      }

      processOrchestratorResponse(data, specHistory, settings.versionScheme)
    } catch {
      setError('Network error. Please check your connection and try again.')
      setActiveAgentId(null)
    }
    setLoading(false)
  }, [specHistory, settings.versionScheme, processOrchestratorResponse])

  const handleConversationReply = useCallback(async (reply: string) => {
    setLoading(true)
    setError(null)
    setConversation(prev => [...prev, { role: 'user', content: reply }])
    setActiveAgentId(SPEC_ORCHESTRATOR_ID)

    try {
      const result = await callAIAgent(reply, SPEC_ORCHESTRATOR_ID, { session_id: sessionId })
      setActiveAgentId(null)

      if (!result.success) {
        setError(result.error ?? 'Failed to get response. Please try again.')
        setLoading(false)
        return
      }

      const data = parseAgentResponse<any>(result)
      if (!data) {
        setError('Unable to parse response. Please try again.')
        setLoading(false)
        return
      }

      processOrchestratorResponse(data, specHistory, settings.versionScheme)
    } catch {
      setError('Network error. Please check your connection and try again.')
      setActiveAgentId(null)
    }
    setLoading(false)
  }, [sessionId, specHistory, settings.versionScheme, processOrchestratorResponse])

  const handleRefineSpec = useCallback(async (feedback: string) => {
    setLoading(true)
    setError(null)
    setConversation(prev => [...prev, { role: 'user', content: `[Refinement feedback]: ${feedback}` }])
    setActiveAgentId(SPEC_ORCHESTRATOR_ID)

    try {
      const refinementMsg = `Please refine the specification based on this feedback: ${feedback}`
      const result = await callAIAgent(refinementMsg, SPEC_ORCHESTRATOR_ID, { session_id: sessionId })
      setActiveAgentId(null)

      if (!result.success) {
        setError(result.error ?? 'Failed to refine specification.')
        setLoading(false)
        return
      }

      const data = parseAgentResponse<any>(result)
      if (data) processOrchestratorResponse(data, specHistory, settings.versionScheme)
    } catch {
      setError('Network error.')
      setActiveAgentId(null)
    }
    setLoading(false)
  }, [sessionId, specHistory, settings.versionScheme, processOrchestratorResponse])

  const handlePublish = useCallback(async (publishSettings: { versionTag: string; notionPageName: string; githubRepo: string; githubFilePath: string; commitMessage: string }) => {
    if (!specification) return
    setPublishLoading(true)
    setPublishError(null)
    setPublishResult(null)
    setActiveAgentId(DOC_PUBLISHER_ID)

    const publishMessage = `Publish this specification:\n\nTitle: ${specification.title}\nVersion: ${publishSettings.versionTag}\n\nNotion Page: ${publishSettings.notionPageName}\nGitHub Repository: ${publishSettings.githubRepo}\nGitHub File Path: ${publishSettings.githubFilePath}\nCommit Message: ${publishSettings.commitMessage}\n\n--- SPECIFICATION ---\n${JSON.stringify(specification, null, 2)}`

    try {
      const result = await callAIAgent(publishMessage, DOC_PUBLISHER_ID)
      setActiveAgentId(null)

      if (!result.success) {
        setPublishError(result.error ?? 'Publishing failed. Please try again.')
        setPublishLoading(false)
        return
      }

      const data = parseAgentResponse<PublishResult>(result)
      if (data) {
        setPublishResult(data)
        if (data.publish_status === 'published') {
          const updated = specHistory.map(item =>
            item.title === specification.title && item.status === 'draft'
              ? { ...item, status: 'published' as const, updatedAt: new Date().toISOString(), version: data.version ?? publishSettings.versionTag }
              : item
          )
          saveHistory(updated)
        }
      } else {
        setPublishError('Unable to parse publish response.')
      }
    } catch {
      setPublishError('Network error during publishing.')
      setActiveAgentId(null)
    }
    setPublishLoading(false)
  }, [specification, specHistory, saveHistory])

  const handleLoadSpec = useCallback((item: SpecHistoryItem) => {
    setSpecification(item.specification)
    setAgentStatus('complete')
    setAgentMessage('')
    setConversation([])
    setPublishResult(null)
    setPublishError(null)
    setActiveView('review')
  }, [])

  const handleDuplicate = useCallback((item: SpecHistoryItem) => {
    const now = new Date().toISOString()
    const newItem: SpecHistoryItem = {
      ...item,
      id: crypto.randomUUID(),
      title: `${item.title} (copy)`,
      createdAt: now,
      updatedAt: now,
      status: 'draft',
    }
    saveHistory([newItem, ...specHistory])
  }, [specHistory, saveHistory])

  const handleDeleteSpec = useCallback((id: string) => {
    saveHistory(specHistory.filter(item => item.id !== id))
  }, [specHistory, saveHistory])

  const handleRepublish = useCallback((item: SpecHistoryItem) => {
    setSpecification(item.specification)
    setAgentStatus('complete')
    setPublishResult(null)
    setPublishError(null)
    setActiveView('review')
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen h-screen flex bg-gradient-to-br from-slate-50 via-slate-100/80 to-blue-50/40 text-foreground font-sans">
        <Sidebar
          activeView={activeView}
          onViewChange={setActiveView}
          hasSpec={specification !== null}
          agentStatus={{ activeAgentId, agents: AGENTS }}
        />

        <div className="flex-1 flex flex-col min-w-0 h-screen">
          <div className="flex items-center justify-end px-6 py-3 border-b border-border/40 bg-white/50 backdrop-blur-[16px]">
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
            </div>
          </div>

          <div className="flex-1 overflow-hidden">
            {activeView === 'workspace' && (
              <WorkspaceSection
                specification={specification}
                conversation={conversation}
                agentStatus={agentStatus}
                agentMessage={agentMessage}
                loading={loading}
                error={error}
                onGenerateSpec={handleGenerateSpec}
                onConversationReply={handleConversationReply}
                onRefineSpec={handleRefineSpec}
                showSample={showSample}
              />
            )}

            {activeView === 'review' && (
              <ReviewPublishSection
                specification={specification}
                onPublish={handlePublish}
                publishLoading={publishLoading}
                publishResult={publishResult}
                publishError={publishError}
                defaultSettings={settings}
              />
            )}

            {activeView === 'history' && (
              <SpecHistorySection
                history={specHistory}
                onLoadSpec={handleLoadSpec}
                onDuplicate={handleDuplicate}
                onDelete={handleDeleteSpec}
                onRepublish={handleRepublish}
              />
            )}

            {activeView === 'settings' && (
              <SettingsSection
                settings={settings}
                onSettingsChange={handleSettingsChange}
              />
            )}
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
