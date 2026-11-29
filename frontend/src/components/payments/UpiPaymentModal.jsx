import React, { useState, useEffect } from 'react'
import { ShieldAlert, CheckCircle2, Loader2, AlertCircle, Smartphone, Receipt } from 'lucide-react'
import Modal from '../common/Modal'
import PaymentReceiptModal from './PaymentReceiptModal'
import { billsApi } from '../../services/api'
import { formatCurrency, formatDate } from '../../utils/formatters'
import clsx from 'clsx'

const PAYMENT_METHODS = [
  'Simulated UPI · GPay',
  'Simulated UPI · PhonePe',
  'Simulated UPI · BHIM',
  'Simulated NetBanking',
]

export default function UpiPaymentModal({
  isOpen,
  onClose,
  bill,
  onPaymentSuccess,
  onCancel,
}) {
  const [step, setStep] = useState('review') // 'review' | 'processing' | 'success' | 'error'
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0])
  const [errorMessage, setErrorMessage] = useState('')
  const [completedPayment, setCompletedPayment] = useState(null)
  const [receiptOpen, setReceiptOpen] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setStep('review')
      setPaymentMethod(PAYMENT_METHODS[0])
      setErrorMessage('')
      setCompletedPayment(null)
      setReceiptOpen(false)
    }
  }, [isOpen, bill?.id])

  if (!bill) return null

  const isProcessing = step === 'processing'

  const handleClose = () => {
    if (isProcessing) return
    onClose?.()
  }

  const handleCancelClick = () => {
    if (isProcessing) return
    onCancel?.()
    onClose?.()
  }

  const handleConfirmPay = async () => {
    if (isProcessing) return
    setStep('processing')
    setErrorMessage('')

    try {
      const res = await billsApi.pay(bill.id, {
        confirmed: true,
        expectedAmount: Number(bill.amount),
        paymentMethod,
      })

      const payload = res?.data?.data || {}
      const updatedBill = payload.bill || { ...bill, status: 'paid', paidAt: new Date().toISOString() }
      const payment = payload.payment || {
        id: Date.now().toString(),
        billId: bill.id,
        biller: bill.provider || bill.name,
        name: bill.name,
        amount: Number(bill.amount),
        paymentDate: new Date().toISOString().slice(0, 10),
        paidAt: new Date().toISOString(),
        category: bill.category || 'other',
        paymentMethod,
        transactionRef: `SIM-${Date.now()}`,
        simulated: true,
      }
      const storageMode = payload.storageMode || res?.data?.storageMode || null

      setCompletedPayment(payment)
      setStep('success')
      onPaymentSuccess?.({ bill: updatedBill, payment, storageMode })
    } catch (err) {
      setErrorMessage(err.message || 'Simulated payment failed. Please try again.')
      setStep('error')
    }
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title={
          step === 'success'
            ? 'Simulated Payment Successful'
            : 'Simulated UPI Payment'
        }
        subtitle={bill.provider ? `${bill.name} · ${bill.provider}` : bill.name}
        size="md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span className="font-medium">
              SIMULATED PAYMENT — No real UPI transaction, PIN, password, or OTP is requested.
            </span>
          </div>

          {step === 'review' && (
            <>
              <div className="rounded-xl bg-gray-50 border border-gray-100 p-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Biller</span>
                  <span className="font-semibold text-gray-900">{bill.provider || bill.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Bill Name</span>
                  <span className="font-medium text-gray-800">{bill.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Category</span>
                  <span className="font-medium text-gray-800 capitalize">{bill.category || 'other'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Due Date</span>
                  <span className="font-medium text-gray-800">{formatDate(bill.dueDate)}</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                  <span className="font-semibold text-gray-700">Amount Payable</span>
                  <span className="text-lg font-bold text-brand-700">{formatCurrency(bill.amount)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                  Select Simulated Method
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PAYMENT_METHODS.map(method => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={clsx(
                        'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors',
                        paymentMethod === method
                          ? 'border-brand-600 bg-brand-50 text-brand-700'
                          : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                      )}
                    >
                      <Smartphone className="w-4 h-4 shrink-0" />
                      <span className="truncate">{method}</span>
                    </button>
                  ))}
                </div>
                <p className="text-xs text-gray-500 pt-1">
                  Demo UPI ID: <span className="font-mono font-semibold text-gray-800">bolbill.demo@okicici</span>
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                <button type="button" onClick={handleCancelClick} className="btn-secondary">
                  Cancel
                </button>
                <button type="button" onClick={handleConfirmPay} className="btn-primary">
                  Confirm Simulated Payment
                </button>
              </div>
            </>
          )}

          {step === 'processing' && (
            <div className="py-10 flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="w-10 h-10 text-brand-600 animate-spin" />
              <p className="text-sm font-semibold text-gray-900">Simulating UPI confirmation...</p>
              <p className="text-xs text-gray-500">
                Recording {formatCurrency(bill.amount)} via {paymentMethod}
              </p>
            </div>
          )}

          {step === 'error' && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Unable to complete simulated payment</p>
                  <p className="text-xs mt-1">{errorMessage}</p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button type="button" onClick={handleCancelClick} className="btn-secondary">
                  Cancel
                </button>
                <button type="button" onClick={handleConfirmPay} className="btn-primary">
                  Retry
                </button>
              </div>
            </div>
          )}

          {step === 'success' && completedPayment && (
            <div className="space-y-4">
              <div className="rounded-xl bg-green-50 border border-green-200 p-4 text-center space-y-1.5">
                <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto" />
                <p className="text-base font-bold text-gray-900">
                  {formatCurrency(completedPayment.amount)} Paid (Simulated)
                </p>
                <p className="text-xs text-gray-600">
                  Reference: <span className="font-mono font-semibold">{completedPayment.transactionRef}</span>
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setReceiptOpen(true)}
                  className="btn-secondary"
                >
                  <Receipt className="w-4 h-4" />
                  View Receipt
                </button>
                <button type="button" onClick={handleClose} className="btn-primary">
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <PaymentReceiptModal
        isOpen={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        payment={completedPayment}
      />
    </>
  )
}
