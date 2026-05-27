/**
 * GraphView.jsx
 * Interactive SVG cross-reference graph for Austrian law paragraphs.
 *
 * Props:
 *   answerCitations  [{paragraph, law}, �]  � citations from the last AI answer.
 *                    When set, the graph is scoped to only those �� + neighbours.
 *   onClearAnswer    () => void              � called when user wants to exit answer mode.
 */
import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import type { MouseEvent as ReactMouseEvent, TouchEvent as ReactTouchEvent, WheelEvent as ReactWheelEvent } from 'react'
import { useDispatch, useSelector } from "react-redux"
import {
  setLawFilter, setLimit,
  selectLawFilter, selectLimit,
  loadGraph, loadGraphForAnswer,
  selectGraphNodes, selectGraphEdges, selectGraphStats,
  selectGraphAnchorIds, selectGraphLoading, selectGraphError,
} from "../store/graphSlice"
import { selectToken } from "../store/authSlice"
import type { AppDispatch } from '../store/store'
import type { AnswerCitation, GraphNode } from '../api/graph'
import {
  LAW_COLORS,
  LAW_FALLBACK,
  LAWS_ORDER,
  GRAPH_LAYOUT_ORIGIN_X,
  buildLayoutParams,
  computeGraphLayout,
  type GraphLayoutParams,
  type GraphPositions,
} from './graph/graphLayout'

type GraphViewProps = {
  answerCitations?: AnswerCitation[]
  onClearAnswer: () => void
}

type GraphSelection = GraphNode | null

const getLawColor = (law?: string) => {
  if (!law) return LAW_FALLBACK
  return LAW_COLORS[law as keyof typeof LAW_COLORS] ?? LAW_FALLBACK
}

export default function GraphView({ answerCitations = [], onClearAnswer }: GraphViewProps) {
  const dispatch   = useDispatch<AppDispatch>()
  const lawFilter  = useSelector(selectLawFilter)
  const limit      = useSelector(selectLimit)
  const token      = useSelector(selectToken)
  const nodes      = useSelector(selectGraphNodes)
  const edges      = useSelector(selectGraphEdges)
  const stats      = useSelector(selectGraphStats)
  const anchorIds  = useSelector(selectGraphAnchorIds)
  const loading    = useSelector(selectGraphLoading)
  const error      = useSelector(selectGraphError)

  const [positions, setPositions] = useState<GraphPositions>({})
  const [selected,  setSelected]  = useState<GraphSelection>(null)
  const [highlightNodes, setHighlightNodes] = useState<Set<number>>(new Set())  // ids of Shift/Ctrl+Shift clicked nodes
  const [pan,  setPan]  = useState({ x: 30, y: 20 })
  const [zoom, setZoom] = useState(0.85)
  const [layoutParams, setLayoutParams] = useState<GraphLayoutParams>({ nw: 188, nh: 64, cg: 60, rg: 10 })
  const [isNarrowViewport, setIsNarrowViewport] = useState(false)

  const answerMode = answerCitations.length > 0

  const dragging  = useRef<'canvas' | 'node' | 'pinch' | null>(null)
  const dragStart = useRef<{ mx: number; my: number; ox: number; oy: number; nodeId: number | null }>({ mx:0, my:0, ox:0, oy:0, nodeId:null })
  const curPan    = useRef(pan)
  const curZoom   = useRef(zoom)
  const curPos    = useRef<GraphPositions>(positions)
  const wasDrag   = useRef(false)
  const touchStart = useRef({ dist: 0, cx: 0, cy: 0 })
  const isMobile  = useRef(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent))
  useEffect(() => { curPan.current  = pan       }, [pan])
  useEffect(() => { curZoom.current = zoom      }, [zoom])
  useEffect(() => { curPos.current  = positions }, [positions])
  const anchorIdSet = useMemo(() => new Set(anchorIds), [anchorIds])

  useEffect(() => {
    const lp = buildLayoutParams(nodes.length, isMobile.current)
    setLayoutParams(lp)
    setPositions(computeGraphLayout(nodes, lp))
    setSelected(null)
    setHighlightNodes(new Set())
  }, [nodes])

  useEffect(() => {
    const updateViewportMode = () => {
      setIsNarrowViewport(window.innerWidth < 1100)
    }

    updateViewportMode()
    window.addEventListener('resize', updateViewportMode)
    return () => window.removeEventListener('resize', updateViewportMode)
  }, [])

  const loadFull = useCallback(async () => {
    dispatch(loadGraph({ law: lawFilter, limit, token }))
  }, [dispatch, lawFilter, limit, token])

  const loadAnswer = useCallback(async () => {
    if (!answerCitations.length) return
    setPan({ x: 30, y: 20 }); setZoom(1)
    dispatch(loadGraphForAnswer({ citations: answerCitations, token }))
  }, [dispatch, answerCitations, token])

  useEffect(() => { if (answerMode) loadAnswer(); else loadFull() }, [answerMode, loadAnswer, loadFull])

  const onWheel = useCallback((e: ReactWheelEvent<HTMLDivElement>) => {
    e.preventDefault()
    const rect = e.currentTarget.getBoundingClientRect()
    const mx = e.clientX - rect.left   // cursor X relative to viewport
    const my = e.clientY - rect.top    // cursor Y relative to viewport
    const factor = e.deltaY < 0 ? 1.12 : 0.9
    setZoom(oldZ => {
      const newZ = Math.max(0.15, Math.min(3, oldZ * factor))
      // keep the world-point under the cursor fixed
      setPan(p => ({
        x: mx - (mx - p.x) * (newZ / oldZ),
        y: my - (my - p.y) * (newZ / oldZ),
      }))
      return newZ
    })
  }, [])

  const onViewportMouseDown = useCallback((e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    dragging.current = "canvas"
    wasDrag.current = false
    dragStart.current = { mx: e.clientX, my: e.clientY, ox: curPan.current.x, oy: curPan.current.y, nodeId: null }
  }, [])

  const onNodeMouseDown = useCallback((e: ReactMouseEvent<HTMLDivElement>, nodeId: number) => {
    e.stopPropagation(); if (e.button !== 0) return
    const pos = curPos.current[nodeId] || { x:0, y:0 }
    dragging.current = "node"; dragStart.current = { mx: e.clientX, my: e.clientY, ox: pos.x, oy: pos.y, nodeId }
  }, [])

  const onMouseMove = useCallback((e: ReactMouseEvent<HTMLDivElement>) => {
    if (!dragging.current) return
    const { mx, my, ox, oy, nodeId } = dragStart.current; const z = curZoom.current
    const dx = (e.clientX - mx) / z; const dy = (e.clientY - my) / z
    if (dragging.current === "canvas") {
      if (Math.abs(e.clientX - mx) > 4 || Math.abs(e.clientY - my) > 4) wasDrag.current = true
      setPan({ x: ox + dx * z, y: oy + dy * z })
    }
    else if (dragging.current === "node") {
      if (nodeId == null) return
      setPositions(prev => ({ ...prev, [nodeId as number]: { x: ox+dx, y: oy+dy } }))
    }
  }, [])
  const onMouseUp = useCallback(() => {
    // only clear selections on a true click (no drag movement)
    if (dragging.current === "canvas" && !wasDrag.current) {
      setSelected(null); setHighlightNodes(new Set())
    }
    dragging.current = null
  }, [])

  // -- Touch Events for Mobile (Android/iOS) ------------------------------

  const getTouchDistance = useCallback((t1: ReactTouchEvent<HTMLDivElement>['touches'][number], t2: ReactTouchEvent<HTMLDivElement>['touches'][number]) => {
    const dx = t1.clientX - t2.clientX
    const dy = t1.clientY - t2.clientY
    return Math.sqrt(dx * dx + dy * dy)
  }, [])

  const getTouchCenter = useCallback((t1: ReactTouchEvent<HTMLDivElement>['touches'][number], t2: ReactTouchEvent<HTMLDivElement>['touches'][number]) => ({
    x: (t1.clientX + t2.clientX) / 2,
    y: (t1.clientY + t2.clientY) / 2,
  }), [])

  const onTouchStart = useCallback((e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      // Single touch = pan
      const touch = e.touches[0]
      dragging.current = "canvas"
      wasDrag.current = false
      dragStart.current = { mx: touch.clientX, my: touch.clientY, ox: curPan.current.x, oy: curPan.current.y, nodeId: null }
    } else if (e.touches.length === 2) {
      // Two touches = pinch zoom
      e.preventDefault()
      const t1 = e.touches[0]
      const t2 = e.touches[1]
      const dist = getTouchDistance(t1, t2)
      const center = getTouchCenter(t1, t2)
      touchStart.current = { dist, cx: center.x, cy: center.y }
      dragging.current = "pinch"
    }
  }, [getTouchDistance, getTouchCenter])

  const onTouchMove = useCallback((e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1 && dragging.current === "canvas") {
      const touch = e.touches[0]
      const { mx, my, ox, oy } = dragStart.current
      const z = curZoom.current
      const dx = (touch.clientX - mx) / z
      const dy = (touch.clientY - my) / z
      if (Math.abs(touch.clientX - mx) > 5 || Math.abs(touch.clientY - my) > 5) {
        wasDrag.current = true
      }
      setPan({ x: ox + dx * z, y: oy + dy * z })
    } else if (e.touches.length === 2 && dragging.current === "pinch") {
      e.preventDefault()
      const t1 = e.touches[0]
      const t2 = e.touches[1]
      const newDist = getTouchDistance(t1, t2)
      const newCenter = getTouchCenter(t1, t2)
      const { dist: oldDist, cx, cy } = touchStart.current
      
      // Zoom
      const factor = newDist / oldDist
      setZoom(oldZ => {
        const newZ = Math.max(0.15, Math.min(3, oldZ * factor))
        // Keep zoom centered between fingers
        setPan(p => ({
          x: cx - (cx - p.x) * (newZ / oldZ),
          y: cy - (cy - p.y) * (newZ / oldZ),
        }))
        return newZ
      })
      
      // Update touchStart for next move
      touchStart.current = { dist: newDist, cx: newCenter.x, cy: newCenter.y }
    }
  }, [getTouchDistance, getTouchCenter])

  const onTouchEnd = useCallback(() => {
    if (dragging.current === "canvas" && !wasDrag.current) {
      setSelected(null)
      setHighlightNodes(new Set())
    }
    dragging.current = null
  }, [])

  const onNodeTouchStart = useCallback((e: ReactTouchEvent<HTMLDivElement>, nodeId: number) => {
    e.stopPropagation()
    if (e.touches.length !== 1) return
    const touch = e.touches[0]
    const pos = curPos.current[nodeId] || { x:0, y:0 }
    dragging.current = "node"
    wasDrag.current = false
    dragStart.current = { mx: touch.clientX, my: touch.clientY, ox: pos.x, oy: pos.y, nodeId }
  }, [])

  const onNodeTouchEnd = useCallback((e: ReactTouchEvent<HTMLDivElement>, node: GraphNode) => {
    if (!wasDrag.current && e.touches.length === 0) {
      // This was a tap, not a drag
      setSelected(prev => prev?.id === node.id ? null : node)
    }
    dragging.current = null
  }, [])

  const nodeCenter = useCallback((nodeId: number) => {
    const p = positions[nodeId]; return p ? { x: p.x + layoutParams.nw/2, y: p.y + layoutParams.nh/2 } : null
  }, [positions, layoutParams])

  const nodeMap = useMemo<Record<number, GraphNode>>(() => {
    const map: Record<number, GraphNode> = {}
    nodes.forEach((node) => {
      map[node.id] = node
    })
    return map
  }, [nodes])

  // Set of IDs directly connected to any highlighted node (Shift/Ctrl+Shift)
  const connectedIds = useMemo(() => {
    if (!highlightNodes.size) return new Set()
    const ids = new Set()
    edges.forEach(e => {
      if (highlightNodes.has(e.from_id)) ids.add(e.to_id)
      if (highlightNodes.has(e.to_id))   ids.add(e.from_id)
    })
    // exclude the highlighted nodes themselves from connectedIds
    highlightNodes.forEach(id => ids.delete(id))
    return ids
  }, [highlightNodes, edges])

  const { nw: NODE_W, nh: NODE_H, cg: COL_GAP } = layoutParams
  const maxY   = Object.values(positions).reduce((acc, p) => Math.max(acc, p.y), 0)
  const canvasW = LAWS_ORDER.length * (NODE_W + COL_GAP) + 200
  const canvasH = Math.max(maxY + NODE_H + 100, 600)

  const renderAnswerBanner = () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px', background: 'rgba(120,53,15,0.6)', borderBottom: '1px solid rgba(245,158,11,0.4)', flexWrap: 'wrap' }}>
      <span style={{ color: '#fcd34d', fontSize: 12, fontWeight: 600 }}>
        Gefiltert nach letzter Antwort
        <span style={{ fontWeight: 400, color: 'rgba(253,230,138,0.85)', marginLeft: 6 }}>
          {anchorIdSet.size} direkt zitierte Paragraphen + {nodes.length - anchorIdSet.size} Querverweise
        </span>
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginLeft: 4 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'rgba(253,230,138,0.85)' }}>
          <span style={{ width: 12, height: 12, borderRadius: 3, display: 'inline-block', border: '2px solid #f59e0b' }} />direkt zitiert
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#9ca3af' }}>
          <span style={{ width: 12, height: 12, borderRadius: 3, display: 'inline-block', border: '2px solid #6366f1' }} />Querverweis-Nachbar
        </span>
      </div>
      <button
        onClick={onClearAnswer}
        style={{ marginLeft: 'auto', fontSize: 12, padding: '6px 10px', borderRadius: 6, background: '#374151', color: '#fff', border: '1px solid rgba(255,255,255,0.14)', cursor: 'pointer' }}
      >Alle Paragraphen anzeigen</button>
    </div>
  )

  const renderMainToolbar = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '12px 16px', background: '#16213e', borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 16, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap' }}>Paragraph-Graph</span>
        {answerMode && (
          <button onClick={loadAnswer} style={{ fontSize: 12, padding: '7px 10px', borderRadius: 6, background: '#b45309', color: '#fff', border: '1px solid rgba(255,255,255,0.14)', cursor: 'pointer', whiteSpace: 'nowrap' }}>Neu laden</button>
        )}
        {!answerMode && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <select value={lawFilter} onChange={e=>dispatch(setLawFilter(e.target.value))} style={{ fontSize: 12, padding: '7px 8px', borderRadius: 6, background: '#374151', border: '1px solid rgba(255,255,255,0.18)', color: '#fff', whiteSpace: 'nowrap' }}>
              <option value="">Alle Gesetze</option>
              {LAWS_ORDER.map(l=><option key={l} value={l}>{l}</option>)}
            </select>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#9ca3af', whiteSpace: 'nowrap' }}>Knoten:
              <input type="number" min={10} max={2000} step={10} value={limit} onChange={e=>dispatch(setLimit(Number(e.target.value)))} style={{ width: 70, fontSize: 12, padding: '7px 8px', borderRadius: 6, background: '#374151', border: '1px solid rgba(255,255,255,0.18)', color: '#fff' }} />
            </label>
            <button onClick={loadFull} style={{ fontSize: 12, padding: '7px 10px', borderRadius: 6, background: '#ED2939', color: '#fff', border: '1px solid rgba(255,255,255,0.14)', cursor: 'pointer', whiteSpace: 'nowrap' }}>Laden</button>
            <button onClick={() => dispatch(setLimit(2000))} style={{ fontSize: 12, padding: '7px 10px', borderRadius: 6, background: '#4338ca', color: '#fff', border: '1px solid rgba(255,255,255,0.14)', cursor: 'pointer', whiteSpace: 'nowrap' }} title="Alle Paragraphen aller Gesetze laden">Alle Paragraphen</button>
          </div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={() => { setPan({x:30,y:20}); setZoom(answerMode?1:0.85) }} style={{ fontSize: 12, padding: '7px 10px', borderRadius: 6, background: '#4b5563', color: '#fff', border: '1px solid rgba(255,255,255,0.14)', cursor: 'pointer', whiteSpace: 'nowrap' }}>Reset Ansicht</button>
          <button onClick={() => setPositions(computeGraphLayout(nodes, layoutParams))} style={{ fontSize: 12, padding: '7px 10px', borderRadius: 6, background: '#4b5563', color: '#fff', border: '1px solid rgba(255,255,255,0.14)', cursor: 'pointer', whiteSpace: 'nowrap' }}>Reset Layout</button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button onClick={()=>setZoom(z=>Math.min(3,z*1.15))} style={{ fontSize: 12, width: 28, height: 28, borderRadius: 6, background: '#4b5563', color: '#fff', border: '1px solid rgba(255,255,255,0.14)', cursor: 'pointer' }}>+</button>
          <span style={{ fontSize: 12, width: 44, textAlign: 'center', color: '#d1d5db' }}>{(zoom*100).toFixed(0)}%</span>
          <button onClick={()=>setZoom(z=>Math.max(0.15,z*0.87))} style={{ fontSize: 12, width: 28, height: 28, borderRadius: 6, background: '#4b5563', color: '#fff', border: '1px solid rgba(255,255,255,0.14)', cursor: 'pointer' }}>-</button>
        </div>
      </div>
      {stats && (
        <div style={{ display: 'flex', gap: 14, fontSize: 12, color: '#9ca3af', flexWrap: 'wrap', alignItems: 'center' }}>
          <span>{stats.nodes} Knoten</span><span>{stats.edges} Kanten</span>
          <span style={{ color: '#6b7280' }} title="Shift+Klick: Verbindungen hervorheben | Ctrl+Shift+Klick: Knoten zur Auswahl hinzufügen">Shift = Highlight | Ctrl+Shift = Hinzufügen</span>
        </div>
      )}
    </div>
  )

  // -- Render helpers --------------------------------------------------------

  const renderLawFilterBar = () => {
    if (answerMode) return null
    return (
      <div style={{ display: 'flex', gap: 8, padding: '8px 16px', background: 'rgba(22,33,62,0.6)', borderBottom: '1px solid rgba(255,255,255,0.08)', flexWrap: 'wrap', overflowX: 'auto' }}>
        {LAWS_ORDER.map(law => {
          const c = LAW_COLORS[law]
          return (
            <button key={law} onClick={()=>dispatch(setLawFilter(lawFilter===law?"":law))}
              style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, padding: '4px 12px', borderRadius: 999, border: lawFilter===law ? '1px solid #fff' : '1px solid transparent', backgroundColor: lawFilter===law ? c.bg : 'transparent', color: '#d1d5db', whiteSpace: 'nowrap', cursor: 'pointer' }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, display: 'inline-block', backgroundColor: c.border }} />
              <span>{law}</span>
            </button>
          )
        })}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 8, whiteSpace: 'nowrap' }}>
          <svg width="24" height="8" style={{ overflow:"visible" }}>
            <defs><marker id="aL" markerWidth="6" markerHeight="5" refX="6" refY="2.5" orient="auto"><polygon points="0 0, 6 2.5, 0 5" fill="#f59e0b"/></marker></defs>
            <line x1="0" y1="4" x2="18" y2="4" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2" markerEnd="url(#aL)"/>
          </svg>
          <span style={{ fontSize: 12, color: '#9ca3af' }}>Querverweis</span>
        </div>
      </div>
    )
  }

  const renderEdges = () => (
    <svg style={{ position:"absolute", top:0, left:0, pointerEvents:"none", zIndex:1 }} width={canvasW} height={canvasH}>
      <defs>
        <linearGradient id="crossRefGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.95"/><stop offset="100%" stopColor="#ef4444" stopOpacity="0.85"/>
        </linearGradient>
        <marker id="arrowHead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" fill="#f59e0b" opacity="0.9"/>
        </marker>
        <filter id="glowFilter">
          <feGaussianBlur stdDeviation="1.5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      {edges.map((edge, i) => {
        const s = nodeCenter(edge.from_id)
        const t = nodeCenter(edge.to_id)
        if (!s || !t) return null
        const isHL = highlightNodes.has(edge.from_id) || highlightNodes.has(edge.to_id)
        const isAE = answerMode && (anchorIdSet.has(edge.from_id) || anchorIdSet.has(edge.to_id))
        const isDim = (highlightNodes.size > 0 && !isHL) || (answerMode && highlightNodes.size === 0 && !isAE)
        return <line key={i} x1={s.x} y1={s.y} x2={t.x} y2={t.y}
          stroke={isHL ? "#ffffff" : "url(#crossRefGrad)"}
          strokeWidth={isHL ? 3 : isAE ? 2 : 1.5}
          strokeDasharray={isHL ? "10,4" : "7,4"}
          strokeLinecap="round" markerEnd="url(#arrowHead)"
          opacity={isDim ? 0.1 : isHL ? 1 : isAE ? 0.85 : 0.55}
          filter={isHL ? "url(#glowFilter)" : isAE ? "url(#glowFilter)" : undefined}
        />
      })}
    </svg>
  )

  const renderNodes = () => nodes.map(node => {
    const pos = positions[node.id]
    if (!pos) return null
    const c = getLawColor(node.law_acronym)
    const isSel = selected?.id === node.id
    const isHL = highlightNodes.has(node.id)
    const isConn = connectedIds.has(node.id)
    const isAnchor = anchorIdSet.has(node.id)
    const isDim = (highlightNodes.size > 0 && !isHL && !isConn) || (answerMode && highlightNodes.size === 0 && !isAnchor)
    const bColor = isHL ? "#ffffff" : isConn ? "#38bdf8" : (answerMode && isAnchor ? "#f59e0b" : c.border)
    const bWidth = isHL || isConn || (answerMode && isAnchor) ? 3 : 2
    const shadow = isHL
      ? "0 0 0 3px rgba(255,255,255,0.35), 0 6px 20px rgba(0,0,0,0.7)"
      : isConn
        ? "0 0 14px 4px rgba(56,189,248,0.55), 0 4px 12px rgba(0,0,0,0.5)"
        : answerMode && isAnchor
          ? "0 0 12px 3px rgba(245,158,11,0.5), 0 4px 12px rgba(0,0,0,0.5)"
          : "0 2px 8px rgba(0,0,0,0.4)"
    return (
      <div key={node.id}
        onMouseDown={e => onNodeMouseDown(e, node.id)}
        onTouchStart={e => onNodeTouchStart(e, node.id)}
        onTouchEnd={e => onNodeTouchEnd(e, node)}
        onClick={e => {
          e.stopPropagation()
          // Skip modifier keys on mobile
          if (isMobile.current) {
            setSelected(prev => prev?.id === node.id ? null : node)
          } else {
            if (e.ctrlKey && e.shiftKey) {
              setHighlightNodes(prev => {
                const next = new Set(prev)
                if (next.has(node.id)) next.delete(node.id)
                else next.add(node.id)
                return next
              })
              setSelected(node)
            } else if (e.shiftKey) {
              setHighlightNodes(prev => prev.size === 1 && prev.has(node.id) ? new Set() : new Set([node.id]))
              setSelected(node)
            } else {
              setSelected(prev => prev?.id === node.id ? null : node)
            }
          }
        }}
        style={{ position:"absolute", left:pos.x, top:pos.y, width:NODE_W, height:NODE_H,
          zIndex: isHL ? 10 : isConn ? 5 : isSel ? 4 : 2, cursor:"pointer",
          backgroundColor:c.bg, border:`${bWidth}px solid ${bColor}`, borderRadius: NODE_H < 50 ? 4 : 8,
          padding: NODE_H < 50 ? "3px 6px" : "6px 10px", userSelect:"none", boxShadow:shadow, overflow:"hidden",
          opacity: isDim ? 0.2 : 1, transition:"box-shadow 0.12s, border-color 0.12s, opacity 0.15s",
          touchAction: "none", // Prevent mobile browser defaults
          WebkitTapHighlightColor: "transparent", // Remove tap highlight on Android
        }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline" }}>
          <span style={{ color:"#fff", fontWeight:800, fontSize: NODE_H < 50 ? 12 : 15 }}>
            {isConn && !isHL && <span style={{ color:"#38bdf8", marginRight:3, fontSize:10 }}>?</span>}
            {answerMode && isAnchor && <span style={{ color:"#f59e0b", marginRight:3 }}>★</span>}
            § {node.paragraph_nr}
          </span>
          <span style={{ backgroundColor:c.badge, color:c.text, fontSize: NODE_H < 50 ? 9 : 10, borderRadius:4, padding:"1px 4px" }}>{node.law_acronym}</span>
        </div>
        {NODE_H >= 50 && node.heading && <div style={{ color:c.text, fontSize:11, marginTop:3, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", opacity:0.85 }}>{node.heading}</div>}
        {NODE_H >= 50 && (node.degree ?? 0) > 0 && <div style={{ color:c.text, fontSize:10, marginTop:2, opacity:0.6 }}>{node.degree ?? 0} Verweise</div>}
      </div>
    )
  })

  const renderGraphCanvas = () => (
    <div
      className="flex-1 overflow-hidden relative bg-[#0d1117]"
      style={{ 
        cursor: dragging.current === "canvas" ? "grabbing" : "grab",
        touchAction: "none", // Prevent default touch behaviors (pull-to-refresh, etc.)
        WebkitTouchCallout: "none", // Disable iOS callout
        WebkitUserSelect: "none",
        userSelect: "none",
      }}
      onMouseDown={onViewportMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
      onWheel={onWheel}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
    >
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage:"radial-gradient(circle, #ffffff08 1px, transparent 1px)", backgroundSize:"28px 28px" }} />
      {loading && <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-10 text-gray-300 text-sm">? Lade Graph-Daten�</div>}
      {error && <div className="absolute inset-0 flex items-center justify-center z-10 text-red-400 text-sm">? {error}</div>}

      <div className="absolute pointer-events-none z-10" style={{ top:0, left:0, transform:`translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin:"0 0", width:canvasW }}>
        {LAWS_ORDER.map((law, i) => {
          const c = LAW_COLORS[law]
          return <div key={law} style={{ position:"absolute", left:GRAPH_LAYOUT_ORIGIN_X+i*(NODE_W+COL_GAP), top:10, width:NODE_W, textAlign:"center", color:c.border, fontWeight:700, fontSize:14, letterSpacing:"0.05em" }}>{law}</div>
        })}
      </div>

      <div style={{ 
        transform:`translate(${pan.x}px,${pan.y}px) scale(${zoom})`, 
        transformOrigin:"0 0", 
        position:"absolute", 
        width:canvasW, 
        height:canvasH,
        willChange: dragging.current ? "transform" : "auto", // Performance optimization
      }}>
        {renderEdges()}
        {renderNodes()}
      </div>

      {!loading && !error && nodes.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-gray-500 text-sm">Keine Knoten gefunden.</div>
      )}
    </div>
  )

  const renderDetailSidebar = () => {
    if (!selected) return null
    const conn = edges.filter(e => e.from_id === selected.id || e.to_id === selected.id).slice(0, 20)
    const panel = (
      <div style={{
        width: isNarrowViewport ? 'min(100%, 28rem)' : '18rem',
        maxWidth: '100%',
        height: isNarrowViewport ? '100%' : 'auto',
        flexShrink: isNarrowViewport ? 1 : 0,
        borderLeft: '1px solid rgba(255,255,255,0.12)',
        background: '#16213e',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        padding: 16,
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <span style={{ fontSize: 12, color: '#9ca3af' }}>{selected.law_acronym}</span>
            <h3 style={{ color: '#fff', fontWeight: 700, fontSize: 24, lineHeight: 1.1, margin: '2px 0 0 0' }}>
              {anchorIdSet.has(selected.id) && <span style={{ color: '#fbbf24', marginRight: 6 }}>★</span>}
              § {selected.paragraph_nr}
            </h3>
            {selected.heading && <p style={{ color: '#d1d5db', fontSize: 13, margin: '4px 0 0 0', lineHeight: 1.35 }}>{selected.heading}</p>}
          </div>
          <button onClick={() => setSelected(null)} style={{ color: '#9ca3af', fontSize: 28, lineHeight: 1, marginLeft: 8, background: 'transparent', border: 'none', cursor: 'pointer' }}>×</button>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: '#9ca3af', background: 'rgba(255,255,255,0.08)', borderRadius: 999, padding: '4px 10px' }}>{selected.degree ?? 0} Verweise</span>
          {anchorIdSet.has(selected.id) && <span style={{ fontSize: 12, color: '#fcd34d', background: 'rgba(120,53,15,0.45)', borderRadius: 999, padding: '4px 10px' }}>direkt zitiert</span>}
        </div>
        {selected.preview && (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: 12 }}>
            <p style={{ fontSize: 11, color: '#9ca3af', margin: '0 0 8px 0', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Paragraphtext</p>
            <div style={{ fontSize: 14, color: '#d1d5db', lineHeight: 1.6, maxHeight: 240, overflowY: 'auto', paddingRight: 4 }}>
              {selected.preview}{selected.preview.length >= 400 && <span style={{ color: '#6b7280' }}> …</span>}
            </div>
          </div>
        )}
        {conn.length > 0 && (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: 12 }}>
            <p style={{ fontSize: 11, color: '#9ca3af', margin: '0 0 8px 0', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Querverweise</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {conn.map((e, i) => {
                const isOut = e.from_id === selected.id
                const otherId = isOut ? e.to_id : e.from_id
                const other = nodeMap[otherId]
                const oLaw = isOut ? e.to_law : e.from_law
                const c = getLawColor(oLaw)
                return (
                  <button key={i} onClick={() => other && setSelected(other)}
                    style={{ backgroundColor:'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', color: '#d1d5db', textAlign:'left', fontSize:12, padding:'6px 8px', borderRadius:6, display:'flex', alignItems:'center', gap:8, cursor:'pointer' }}>
                    <span style={{ color: isOut ? '#facc15' : '#60a5fa' }}>{isOut ? '→' : '←'}</span>
                    <span style={{ fontSize: 11, fontWeight: 600, borderRadius:4, padding:'2px 6px', backgroundColor:c.badge, color:c.text }}>{oLaw}</span>
                    <span style={{ color: '#d1d5db' }}>§ {other?.paragraph_nr ?? otherId}</span>
                    {other?.heading && <span style={{ color: '#9ca3af', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{other.heading}</span>}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    )

    if (isNarrowViewport) {
      return (
        <div style={{ position: 'absolute', inset: 0, zIndex: 20, background: 'rgba(0,0,0,0.45)', display: 'flex', justifyContent: 'flex-end' }} onClick={() => setSelected(null)}>
          <div style={{ height: '100%' }} onClick={(e) => e.stopPropagation()}>
            {panel}
          </div>
        </div>
      )
    }

    return (
      panel
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {answerMode && renderAnswerBanner()}
      {renderMainToolbar()}
      {renderLawFilterBar()}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0, position: 'relative' }}>
        {renderGraphCanvas()}
        {renderDetailSidebar()}
      </div>
    </div>
  )
}
