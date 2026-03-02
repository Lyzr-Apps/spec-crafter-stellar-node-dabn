'use client'

import { useState, useRef, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { HiOutlineLightBulb, HiOutlineSparkles, HiOutlinePaperAirplane, HiOutlineArrowPath, HiOutlineDocumentText, HiOutlineUserGroup, HiOutlineClipboardDocumentCheck, HiOutlinePaintBrush, HiOutlineWrenchScrewdriver, HiOutlinePuzzlePiece } from 'react-icons/hi2'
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

interface ConversationMessage {
  role: string
  content: string
}

interface WorkspaceProps {
  specification: Specification | null
  conversation: ConversationMessage[]
  agentStatus: string
  agentMessage: string
  loading: boolean
  error: string | null
  onGenerateSpec: (idea: string) => void
  onConversationReply: (reply: string) => void
  onRefineSpec: (feedback: string) => void
  showSample: boolean
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

const PRIORITY_COLORS: Record<string, string> = {
  high: 'bg-red-50 text-red-700 border-red-200',
  medium: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  low: 'bg-blue-50 text-blue-700 border-blue-200',
}

export default function WorkspaceSection({
  specification, conversation, agentStatus, agentMessage, loading, error, onGenerateSpec, onConversationReply, onRefineSpec, showSample
}: WorkspaceProps) {
  const [ideaText, setIdeaText] = useState('')
  const [replyText, setReplyText] = useState('')
  const [feedbackText, setFeedbackText] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [conversation])

  const sampleSpec: Specification = {
    title: 'In-App Notification Center',
    overview: 'A centralized notification system that aggregates alerts, updates, and action items from across the platform into a single, filterable feed with read/unread states and bulk actions.',
    user_stories: [
      { persona: 'Product Manager', story: 'As a PM, I want to receive real-time notifications when sprint items change status so I can stay updated without checking each board.', priority: 'high' },
      { persona: 'Developer', story: 'As a developer, I want to mark notifications as read in bulk so I can efficiently manage my notification queue.', priority: 'medium' },
      { persona: 'Team Lead', story: 'As a team lead, I want to filter notifications by project so I can focus on relevant updates.', priority: 'medium' },
    ],
    acceptance_criteria: [
      { criterion: 'Notifications appear within 3 seconds of the triggering event', edge_cases: ['High volume: 100+ notifications per minute', 'User offline then reconnects'] },
      { criterion: 'Unread count badge updates in real-time on the nav bar', edge_cases: ['Count exceeds 99 (show 99+)', 'Multiple tabs open simultaneously'] },
    ],
    design_ux_requirements: ['Notification panel slides in from the right side', 'Unread items have a subtle left border highlight', 'Smooth transitions when marking items as read'],
    technical_notes: ['Use WebSocket connections for real-time delivery', 'Implement notification deduplication on the server side', 'Store notification preferences per user in the settings table'],
    dependencies: ['WebSocket infrastructure (Socket.io or native)', 'Notification preferences API endpoint', 'User settings service'],
  }

  const sampleConversation: ConversationMessage[] = [
    { role: 'user', content: 'I want to build a notification center for our project management app' },
    { role: 'assistant', content: 'Great idea! Let me ask a few clarifying questions:\n\n1. Should notifications be real-time or polled?\n2. What types of events should trigger notifications?\n3. Do you need notification preferences per user?' },
    { role: 'user', content: 'Real-time notifications. Events like task status changes, mentions, and due date reminders. Yes, users should control their preferences.' },
  ]

  const displaySpec = showSample ? sampleSpec : specification
  const displayConversation = showSample ? sampleConversation : conversation
  const displayStatus = showSample ? 'complete' : agentStatus
  const displayMessage = showSample ? 'Specification generated successfully. Review the output and provide feedback if needed.' : agentMessage

  const hasConversation = displayConversation.length > 0
  const isGathering = displayStatus === 'gathering_requirements'
  const hasSpec = displaySpec !== null

  return (
    <div className="flex h-full">
      {/* Left Column: Input + Conversation */}
      <div className="w-[40%] flex flex-col border-r border-border/60 h-full">
        <div className="p-6 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-foreground mb-1">Workspace</h2>
          <p className="text-xs text-muted-foreground">Describe your feature idea and let AI generate a detailed spec</p>
        </div>

        {!hasConversation && !loading ? (
          <div className="flex-1 px-6 pb-6 flex flex-col">
            <Card className="flex-1 bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md flex flex-col">
              <CardContent className="flex-1 p-4 flex flex-col">
                <div className="flex items-center gap-2 mb-3">
                  <HiOutlineLightBulb className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs font-medium text-muted-foreground">Feature Idea</span>
                </div>
                <Textarea
                  placeholder="Describe your feature idea, problem statement, or rough concept. Be as detailed or brief as you like - the AI will ask clarifying questions..."
                  value={ideaText}
                  onChange={(e) => setIdeaText(e.target.value)}
                  className="flex-1 min-h-[160px] resize-none text-sm border-0 bg-transparent p-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                />
                <Separator className="my-3" />
                <Button
                  onClick={() => { if (ideaText.trim()) onGenerateSpec(ideaText.trim()) }}
                  disabled={!ideaText.trim() || loading}
                  className="w-full font-medium"
                >
                  {loading ? (
                    <><FiLoader className="mr-2 h-4 w-4 animate-spin" /> Generating...</>
                  ) : (
                    <><HiOutlineSparkles className="mr-2 h-4 w-4" /> Generate Spec</>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="flex-1 flex flex-col px-6 pb-6 min-h-0">
            <ScrollArea className="flex-1">
              <div ref={scrollRef} className="space-y-3 pr-2">
                {displayConversation.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                      {renderMarkdown(msg.content ?? '')}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-muted rounded-2xl px-4 py-3 flex items-center gap-2">
                      <FiLoader className="h-4 w-4 animate-spin text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Thinking...</span>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {isGathering && !loading && (
              <div className="pt-3 flex gap-2">
                <Textarea
                  placeholder="Type your response..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="min-h-[60px] resize-none text-sm"
                  rows={2}
                />
                <Button
                  size="sm"
                  className="self-end h-[60px] px-4"
                  onClick={() => { if (replyText.trim()) { onConversationReply(replyText.trim()); setReplyText('') } }}
                  disabled={!replyText.trim() || loading}
                >
                  <HiOutlinePaperAirplane className="h-4 w-4" />
                </Button>
              </div>
            )}

            {displayMessage && !isGathering && !loading && (
              <div className="pt-3">
                <div className="bg-accent/50 rounded-xl px-4 py-2.5 text-xs text-accent-foreground">
                  {displayMessage}
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="px-6 pb-4">
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
              {error}
              <Button variant="ghost" size="sm" className="ml-2 text-red-700 h-6 px-2 text-xs" onClick={() => onGenerateSpec(ideaText)}>
                Retry
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Spec Preview */}
      <div className="w-[60%] flex flex-col h-full">
        <div className="p-6 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HiOutlineDocumentText className="h-5 w-5 text-muted-foreground" />
            <h3 className="text-base font-semibold text-foreground">Specification Preview</h3>
          </div>
          {displayStatus && displayStatus !== 'complete' && (
            <Badge variant="secondary" className="text-xs capitalize">{(displayStatus ?? '').replace(/_/g, ' ')}</Badge>
          )}
          {displayStatus === 'complete' && (
            <Badge variant="secondary" className="text-xs bg-green-50 text-green-700 border-green-200">Complete</Badge>
          )}
        </div>

        {!hasSpec && !loading ? (
          <div className="flex-1 flex items-center justify-center px-6">
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <HiOutlineDocumentText className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-1">Your specification will appear here</h3>
              <p className="text-xs text-muted-foreground max-w-xs">Enter your feature idea on the left and click Generate Spec to get started</p>
            </div>
          </div>
        ) : loading && !hasSpec ? (
          <div className="flex-1 flex items-center justify-center px-6">
            <div className="text-center space-y-4">
              <FiLoader className="h-8 w-8 animate-spin text-muted-foreground mx-auto" />
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-1">Generating specification...</h3>
                <p className="text-xs text-muted-foreground">This may take a moment as the AI analyzes your input</p>
              </div>
              <div className="space-y-2 max-w-sm mx-auto">
                <div className="h-3 bg-muted rounded-full animate-pulse w-full" />
                <div className="h-3 bg-muted rounded-full animate-pulse w-3/4" />
                <div className="h-3 bg-muted rounded-full animate-pulse w-5/6" />
              </div>
            </div>
          </div>
        ) : hasSpec ? (
          <ScrollArea className="flex-1 px-6 pb-6">
            <div className="space-y-4 pr-2">
              {/* Title & Overview */}
              <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
                <CardContent className="p-5">
                  <h2 className="text-lg font-semibold text-foreground mb-2">{displaySpec?.title ?? 'Untitled Specification'}</h2>
                  <div className="text-sm text-muted-foreground leading-relaxed">
                    {renderMarkdown(displaySpec?.overview ?? '')}
                  </div>
                </CardContent>
              </Card>

              <Accordion type="multiple" defaultValue={['stories', 'criteria', 'design', 'tech', 'deps']} className="space-y-3">
                {/* User Stories */}
                <AccordionItem value="stories" className="border-0">
                  <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
                    <AccordionTrigger className="px-5 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <HiOutlineUserGroup className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-semibold">User Stories</span>
                        <Badge variant="outline" className="text-[10px] ml-1">{Array.isArray(displaySpec?.user_stories) ? displaySpec.user_stories.length : 0}</Badge>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-5 pb-4">
                      <div className="space-y-3">
                        {(Array.isArray(displaySpec?.user_stories) ? displaySpec.user_stories : []).map((story, i) => (
                          <div key={i} className="rounded-xl bg-muted/30 border border-border/40 p-3">
                            <div className="flex items-center gap-2 mb-1.5">
                              <Badge variant="secondary" className="text-[10px]">{story?.persona ?? 'Unknown'}</Badge>
                              <Badge variant="outline" className={`text-[10px] ${PRIORITY_COLORS[(story?.priority ?? '').toLowerCase()] ?? 'bg-muted text-muted-foreground'}`}>
                                {story?.priority ?? 'N/A'}
                              </Badge>
                            </div>
                            <p className="text-sm text-foreground leading-relaxed">{story?.story ?? ''}</p>
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </Card>
                </AccordionItem>

                {/* Acceptance Criteria */}
                <AccordionItem value="criteria" className="border-0">
                  <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
                    <AccordionTrigger className="px-5 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <HiOutlineClipboardDocumentCheck className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-semibold">Acceptance Criteria</span>
                        <Badge variant="outline" className="text-[10px] ml-1">{Array.isArray(displaySpec?.acceptance_criteria) ? displaySpec.acceptance_criteria.length : 0}</Badge>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-5 pb-4">
                      <div className="space-y-3">
                        {(Array.isArray(displaySpec?.acceptance_criteria) ? displaySpec.acceptance_criteria : []).map((ac, i) => (
                          <div key={i} className="rounded-xl bg-muted/30 border border-border/40 p-3">
                            <p className="text-sm font-medium text-foreground mb-2">{ac?.criterion ?? ''}</p>
                            {Array.isArray(ac?.edge_cases) && ac.edge_cases.length > 0 && (
                              <div className="space-y-1">
                                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Edge Cases</p>
                                {ac.edge_cases.map((ec, j) => (
                                  <div key={j} className="flex items-start gap-2">
                                    <span className="text-muted-foreground text-xs mt-0.5">--</span>
                                    <span className="text-xs text-muted-foreground">{ec}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </Card>
                </AccordionItem>

                {/* Design/UX */}
                <AccordionItem value="design" className="border-0">
                  <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
                    <AccordionTrigger className="px-5 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <HiOutlinePaintBrush className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-semibold">Design / UX Requirements</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-5 pb-4">
                      <ul className="space-y-2">
                        {(Array.isArray(displaySpec?.design_ux_requirements) ? displaySpec.design_ux_requirements : []).map((req, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                            <span className="text-muted-foreground mt-1 text-xs">--</span>
                            {req}
                          </li>
                        ))}
                      </ul>
                    </AccordionContent>
                  </Card>
                </AccordionItem>

                {/* Technical Notes */}
                <AccordionItem value="tech" className="border-0">
                  <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
                    <AccordionTrigger className="px-5 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <HiOutlineWrenchScrewdriver className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-semibold">Technical Notes</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-5 pb-4">
                      <ul className="space-y-2">
                        {(Array.isArray(displaySpec?.technical_notes) ? displaySpec.technical_notes : []).map((note, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                            <span className="text-muted-foreground mt-1 text-xs">--</span>
                            {note}
                          </li>
                        ))}
                      </ul>
                    </AccordionContent>
                  </Card>
                </AccordionItem>

                {/* Dependencies */}
                <AccordionItem value="deps" className="border-0">
                  <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
                    <AccordionTrigger className="px-5 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <HiOutlinePuzzlePiece className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-semibold">Dependencies</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-5 pb-4">
                      <ul className="space-y-2">
                        {(Array.isArray(displaySpec?.dependencies) ? displaySpec.dependencies : []).map((dep, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                            <span className="text-muted-foreground mt-1 text-xs">--</span>
                            {dep}
                          </li>
                        ))}
                      </ul>
                    </AccordionContent>
                  </Card>
                </AccordionItem>
              </Accordion>

              {/* Refinement Input */}
              {hasSpec && !loading && (
                <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <HiOutlineArrowPath className="h-4 w-4 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground">Refine Specification</span>
                    </div>
                    <Textarea
                      placeholder="Provide feedback or request changes to the specification..."
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      className="min-h-[60px] resize-none text-sm mb-3"
                      rows={2}
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => { if (feedbackText.trim()) { onRefineSpec(feedbackText.trim()); setFeedbackText('') } }}
                      disabled={!feedbackText.trim() || loading}
                      className="font-medium"
                    >
                      <HiOutlineArrowPath className="mr-2 h-4 w-4" /> Regenerate
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </ScrollArea>
        ) : null}
      </div>
    </div>
  )
}
