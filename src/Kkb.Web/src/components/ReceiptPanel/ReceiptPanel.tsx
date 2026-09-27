import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import './ReceiptPanel.css'
import type { ComputedItem, User } from '@src/types'
import { formatPesos, formatServiceChargeHeader } from '@src/format'
import { useReceiptStore } from '@src/store'
import AvatarBundle from '@src/components/AvatarBundle/AvatarBundle'
import { useIsMobile } from '@src/components/BottomSheet/BottomSheet'
import EditableText from '@src/components/EditableText/EditableText'
import UserPicker from '@src/components/UserPicker/UserPicker'

interface ReceiptPanelProps {
  showTip: (event: React.MouseEvent<HTMLElement>, content: ReactNode) => void
  moveTip: (event: React.MouseEvent<HTMLElement>) => void
  hideTip: () => void
}

const tooltipRows = (rows: Array<[string, number]>): ReactNode =>
  rows.map(([label, value]) => (
    <span key={label} className="tooltip-row">
      <span className="tooltip-label">{label}:</span>
      <span className="tooltip-value">{formatPesos(value)}</span>
    </span>
  ))

export default function ReceiptPanel({ showTip, moveTip, hideTip }: ReceiptPanelProps) {
  const users = useReceiptStore((s) => s.users)
  const items = useReceiptStore((s) => s.receipt?.items ?? [])
  const ownerOf = useReceiptStore((s) => s.ownerOf)
  const grossTotal = useReceiptStore((s) => s.receipt?.grossTotal ?? 0)
  const serviceCharge = useReceiptStore((s) => s.receipt?.serviceCharge ?? 0)
  const serviceChargeRate = useReceiptStore(
    (s) => s.receipt?.serviceChargeRate ?? 0,
  )
  const total = useReceiptStore((s) => s.receipt?.total ?? 0)
  const addUser = useReceiptStore((s) => s.addUser)
  const ensureAssignment = useReceiptStore((s) => s.ensureAssignment)
  const toggleAssignment = useReceiptStore((s) => s.toggleAssignment)
  const editItem = useReceiptStore((s) => s.editItem)
  const [pickerItem, setPickerItem] = useState<string | null>(null)
  const [pickerPos, setPickerPos] = useState<{ top: number; left: number } | null>(null)
  const [isCompact, setIsCompact] = useState(() =>
    window.matchMedia('(max-width: 1280px)').matches,
  )
  const mobile = useIsMobile()
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 1280px)')
    const handle = (event: MediaQueryListEvent) => setIsCompact(event.matches)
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
  const totalDiscount = items.reduce((sum, item) => sum + item.discount, 0)

  const totalTip = (item: ComputedItem): Array<[string, number]> => [
    ['Amount', item.amount],
    ...(hasDiscount ? [['Discount', -item.discount] as [string, number]] : []),
    ['Service charge', item.serviceCharge],
    ['Total', item.total],
  ]

  const grandTip = (): Array<[string, number]> => [
    ['Amount', grossTotal],
    ...(hasDiscount ? [['Discount', -totalDiscount] as [string, number]] : []),
    ['Service charge', serviceCharge],
    ['Total', total],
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

  const togglePicker = (itemId: string, event: React.MouseEvent) => {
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
    event: React.MouseEvent<HTMLElement>,
    owners: User[],
  ) => {
    if (!mobile && owners.length > 0) {
      showTip(event, owners.map((o) => o.name).join(', '))
    }
  }

  const showItemTip = (
    event: React.MouseEvent<HTMLElement>,
    item: ComputedItem,
  ) => {
    if (mobile || isCompact) {
      showTip(event, tooltipRows(totalTip(item)))
    }
  }

  const showGrandTip = (event: React.MouseEvent<HTMLElement>) => {
    if (mobile || isCompact) {
      showTip(event, tooltipRows(grandTip()))
    }
  }

  return (
    <div className="card-anchor" ref={wrapperRef}>
      <div className="card">
        <div className="table-scroll">
          <table className="items">
            <thead>
              <tr>
                <th className="col-owner">Owner</th>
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
                    <td
                      className="col-owner"
                      onMouseEnter={(event) => showOwnersTip(event, owners)}
                      onMouseMove={mobile ? undefined : moveTip}
                      onMouseLeave={hideTip}
                    >
                      <AvatarBundle owners={owners} onClick={(e) => togglePicker(item.id, e)} />
                    </td>
                    <td className="col-item">
                      <span className="item-name">{item.name}</span>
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
                      onMouseLeave={hideTip}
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
                <td className="col-owner" />
                <td className="col-item" />
                <td className="col-num col-amount">{formatPesos(grossTotal)}</td>
                {hasDiscount && (
                  <td className="col-num col-discount">{formatPesos(totalDiscount)}</td>
                )}
                <td className="col-num col-service">{formatPesos(serviceCharge)}</td>
                <td
                  className="col-num col-total strong"
                  onMouseEnter={(event) => {
                    if (!mobile) showGrandTip(event)
                  }}
                  onMouseMove={mobile ? undefined : moveTip}
                  onMouseLeave={hideTip}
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
          onAdd={pickerAdd}
          onClose={closePicker}
        />
      )}
    </div>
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