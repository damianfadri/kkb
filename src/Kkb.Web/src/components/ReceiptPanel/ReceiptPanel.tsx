import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import './ReceiptPanel.css'
import type { ComputedItem, User } from '@src/types'
import { totalDiscount } from '@src/calc'
import { formatOwners, formatPesos, formatServiceChargeHeader } from '@src/format'
import { useReceiptStore } from '@src/store'
import AvatarBundle from '@src/components/AvatarBundle/AvatarBundle'
import { useIsMobile } from '@src/hooks/useIsMobile'
import EditableText from '@src/components/EditableText/EditableText'
import Skeleton from '@src/components/Skeleton/Skeleton'
import UserPicker from '@src/components/UserPicker/UserPicker'

interface ReceiptPanelProps {
  showTip: (event: MouseEvent<HTMLElement>, content: ReactNode) => void
  moveTip: (event: MouseEvent<HTMLElement>) => void
  hideTip: () => void
}

interface TooltipRow {
  label: string
  value: number
}

const SKELETON_NAME_WIDTHS = ['62%', '78%', '54%', '70%', '46%', '66%']

const NO_ITEMS: ComputedItem[] = []

const tooltipRows = (rows: TooltipRow[]): ReactNode =>
  rows.map((row) => (
    <span key={row.label} className="tooltip-row">
      <span className="tooltip-label">{row.label}:</span>
      <span className="tooltip-value">{formatPesos(row.value)}</span>
    </span>
  ))

export default function ReceiptPanel({ showTip, moveTip, hideTip }: ReceiptPanelProps) {
  const users = useReceiptStore((s) => s.users)
  const items = useReceiptStore((s) => s.receipt?.items ?? NO_ITEMS)
  const ownerOf = useReceiptStore((s) => s.ownerOf)
  const grossTotal = useReceiptStore((s) => s.receipt?.grossTotal ?? 0)
  const serviceCharge = useReceiptStore((s) => s.receipt?.serviceCharge ?? 0)
  const serviceChargeRate = useReceiptStore(
    (s) => s.receipt?.serviceChargeRate ?? 0,
  )
  const total = useReceiptStore((s) => s.receipt?.total ?? 0)
  const loading = useReceiptStore((s) => s.receipt === null)
  const addUser = useReceiptStore((s) => s.addUser)
  const ensureAssignment = useReceiptStore((s) => s.ensureAssignment)
  const toggleAssignment = useReceiptStore((s) => s.toggleAssignment)
  const setAssignment = useReceiptStore((s) => s.setAssignment)
  const editItem = useReceiptStore((s) => s.editItem)
  const [pickerItem, setPickerItem] = useState<string | null>(null)
  const [pickerPos, setPickerPos] = useState<{ top: number; left: number } | null>(null)
  const [merged, setMerged] = useState(() =>
    window.matchMedia('(max-width: 600px)').matches,
  )
  const mobile = useIsMobile()
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 600px)')
    const handle = (event: MediaQueryListEvent) => setMerged(event.matches)
    mql.addEventListener('change', handle)
    return () => mql.removeEventListener('change', handle)
  }, [])

  const userById = (id: string): User | null =>
    users.find((user) => user.id === id) ?? null

  const ownersForItem = (itemId: string): User[] =>
    (ownerOf[itemId] ?? [])
      .map((id) => userById(id))
      .filter((u): u is User => u !== null)

  const hasDiscount = items.some((item) => item.discount !== 0)

  const totalTip = (item: ComputedItem): TooltipRow[] => [
    { label: 'Amount', value: item.amount },
    ...(hasDiscount ? [{ label: 'Discount', value: -item.discount }] : []),
    { label: 'Service charge', value: item.serviceCharge },
    { label: 'Total', value: item.total },
  ]

  const grandTip = (): TooltipRow[] => [
    { label: 'Amount', value: grossTotal },
    ...(hasDiscount ? [{ label: 'Discount', value: -totalDiscount(items) }] : []),
    { label: 'Service charge', value: serviceCharge },
    { label: 'Total', value: total },
  ]

  const commitCellEdit = (
    itemId: string,
    field: keyof ComputedItem,
    draftValue: string,
  ) => {
    const parsed = parseFloat(draftValue.replace(/,/g, ''))
    if (Number.isFinite(parsed) && parsed >= 0) {
      editItem(itemId, field, parsed)
    }
  }

  const closePicker = () => {
    setPickerItem(null)
    setPickerPos(null)
  }

  const togglePicker = (itemId: string, event: MouseEvent) => {
    event.stopPropagation()
    if (pickerItem === itemId) {
      closePicker()
      return
    }
    const el = event.currentTarget as HTMLElement
    const wrapperRect = wrapperRef.current!.getBoundingClientRect()
    const rect = el.getBoundingClientRect()
    setPickerItem(itemId)
    setPickerPos({
      top: rect.bottom - wrapperRect.top + 7.5,
      left: rect.left - wrapperRect.left + rect.width / 2,
    })
  }

  const pickerAdd = (name: string) => {
    const user = addUser(name)
    if (user && pickerItem) ensureAssignment(pickerItem, user.id)
  }

  const showOwnersTip = (
    event: MouseEvent<HTMLElement>,
    owners: User[],
  ) => {
    if (!merged && owners.length > 0) {
      showTip(event, owners.map((o) => o.name).join(', '))
    }
  }

  const showItemTip = (
    event: MouseEvent<HTMLElement>,
    item: ComputedItem,
  ) => {
    if (mobile) {
      showTip(event, tooltipRows(totalTip(item)))
    }
  }

  const showGrandTip = (event: MouseEvent<HTMLElement>) => {
    if (mobile) {
      showTip(event, tooltipRows(grandTip()))
    }
  }

  if (loading) {
    return (
      <div className="card-anchor" ref={wrapperRef}>
        <div className="card receipt-surface">
          <div className="table-scroll receipt-content" aria-hidden="true">
            <SkeletonTable compact={merged} />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="card-anchor" ref={wrapperRef}>
      <div className="card receipt-surface">
        <div className="table-scroll receipt-content">
          <table className="items">
            <thead>
              <tr>
                {!merged && <th className="col-owner">Owner</th>}
                <th className="col-item">Item</th>
                <th className="col-num col-amount">Amount</th>
                {hasDiscount && <th className="col-num col-discount">Discount</th>}
                <th className="col-num col-service">{formatServiceChargeHeader(serviceChargeRate)}</th>
                <th className="col-num col-total">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const owners = ownersForItem(item.id)
                return (
                  <tr key={item.id} className="item-row">
                    {!merged && (
                      <td
                        className="col-owner"
                        onMouseEnter={(event) => showOwnersTip(event, owners)}
                        onMouseMove={mobile ? undefined : moveTip}
                        onMouseLeave={mobile ? undefined : hideTip}
                      >
                        <AvatarBundle owners={owners} onClick={(e) => togglePicker(item.id, e)} />
                      </td>
                    )}
                    <td className="col-item">
                      {merged ? (
                        <button
                          type="button"
                          className="item-cell"
                          onClick={(event) => togglePicker(item.id, event)}
                          aria-label={`Owners for ${item.name}`}
                        >
                          <span className="item-name">{item.name}</span>
                          {owners.length > 0 ? (
                            <span className="item-owners">{formatOwners(owners)}</span>
                          ) : (
                            <span className="owner-assign">+ Assign owner</span>
                          )}
                        </button>
                      ) : (
                        <span className="item-name">{item.name}</span>
                      )}
                    </td>
                    <td className="col-num col-amount">
                      <EditableCell
                        value={item.amount}
                        onCommit={(draftValue) => commitCellEdit(item.id, 'amount', draftValue)}
                      />
                    </td>
                    {hasDiscount && (
                      <td className="col-num col-discount">
                        <EditableCell
                          value={item.discount}
                          onCommit={(draftValue) => commitCellEdit(item.id, 'discount', draftValue)}
                        />
                      </td>
                    )}
                    <td className="col-num col-service">
                      <EditableCell
                        value={item.serviceCharge}
                        onCommit={(draftValue) =>
                          commitCellEdit(item.id, 'serviceCharge', draftValue)
                        }
                      />
                    </td>
                    <td
                      className="col-num col-total strong"
                      onMouseEnter={(event) => {
                        if (!mobile) showItemTip(event, item)
                      }}
                      onMouseMove={mobile ? undefined : moveTip}
                      onMouseLeave={mobile ? undefined : hideTip}
                      onClick={(event) => {
                        if (mobile) showItemTip(event, item)
                      }}
                    >
                      <span className="cell-editable">
                        {formatPesos(item.total)}
                        <span className="cell-edit-icon">
                          <CellEditIcon />
                        </span>
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="summary grand">
                {!merged && <td className="col-owner" />}
                <td className="col-item" />
                <td className="col-num col-amount">{formatPesos(grossTotal)}</td>
                {hasDiscount && (
                  <td className="col-num col-discount">{formatPesos(totalDiscount(items))}</td>
                )}
                <td className="col-num col-service">{formatPesos(serviceCharge)}</td>
                <td
                  className="col-num col-total strong"
                  onMouseEnter={(event) => {
                    if (!mobile) showGrandTip(event)
                  }}
                  onMouseMove={mobile ? undefined : moveTip}
                  onMouseLeave={mobile ? undefined : hideTip}
                  onClick={(event) => {
                    if (mobile) showGrandTip(event)
                  }}
                >
                  {formatPesos(total)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      {pickerItem && pickerPos && (
        <UserPicker
          position={pickerPos}
          users={users}
          selectedIds={ownerOf[pickerItem] ?? []}
          onAssign={(userId) => ensureAssignment(pickerItem, userId)}
          onToggle={(userId) => toggleAssignment(pickerItem, userId)}
          onSetSelection={(userIds) => setAssignment(pickerItem, userIds)}
          onAdd={pickerAdd}
          onClose={closePicker}
        />
      )}
    </div>
  )
}

function SkeletonTable({ compact }: { compact: boolean }) {
  return (
    <table className="items">
      <thead>
        <tr>
          {!compact && <th className="col-owner">Owner</th>}
          <th className="col-item">Item</th>
          <th className="col-num col-amount">Amount</th>
          <th className="col-num col-discount">Discount</th>
          <th className="col-num col-service">
            SC (
            <Skeleton className="skeleton-rate" width={26} height={11} inline />
            %)
          </th>
          <th className="col-num col-total">Total</th>
        </tr>
      </thead>
      <tbody>
        {SKELETON_NAME_WIDTHS.map((nameWidth, index) => (
          <tr key={index} className="item-row">
            {!compact && (
              <td className="col-owner">
                <Skeleton
                  shape="circle"
                  width={28}
                  height={28}
                  className="skeleton-owner"
                />
              </td>
            )}
            <td className="col-item skeleton-item">
              <Skeleton width={nameWidth} height={13} />
              {compact && (
                <Skeleton
                  className="skeleton-owner-line"
                  width="42%"
                  height={11}
                />
              )}
            </td>
            <td className="col-num col-amount">
              <Skeleton className="skeleton-num" width={64} height={13} />
            </td>
            <td className="col-num col-discount">
              <Skeleton className="skeleton-num" width={48} height={13} />
            </td>
            <td className="col-num col-service">
              <Skeleton className="skeleton-num" width={64} height={13} />
            </td>
            <td className="col-num col-total strong">
              <Skeleton className="skeleton-num" width={72} height={13} />
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="summary grand">
          {!compact && <td className="col-owner" />}
          <td className="col-item" />
          <td className="col-num col-amount">
            <Skeleton className="skeleton-num" width={64} height={14} />
          </td>
          <td className="col-num col-discount">
            <Skeleton className="skeleton-num" width={48} height={14} />
          </td>
          <td className="col-num col-service">
            <Skeleton className="skeleton-num" width={64} height={14} />
          </td>
          <td className="col-num col-total strong">
            <Skeleton className="skeleton-num" width={72} height={14} />
          </td>
        </tr>
      </tfoot>
    </table>
  )
}

function EditableCell({
  value,
  onCommit,
}: {
  value: number
  onCommit: (draftValue: string) => void
}) {
  const icon = (
    <span className="cell-edit-icon">
      <CellEditIcon />
    </span>
  )
  return (
    <EditableText
      value={formatPesos(value)}
      onCommit={onCommit}
      inputClassName="cell-input"
      autoSize
      renderDisplay={(startEditing) => (
        <span className="cell-editable" onClick={startEditing}>
          {formatPesos(value)}
          {icon}
        </span>
      )}
      renderInput={(input) => (
        <span className="cell-editable editing">
          {input}
          {icon}
        </span>
      )}
    />
  )
}

function CellEditIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    </svg>
  )
}
