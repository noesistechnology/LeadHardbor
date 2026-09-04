'use client'

import { useEffect, useState } from 'react'
import { Button, Card, Field, Input, Select, Skeleton, Textarea } from './ui'
import { useToast } from './Toast'
import { paymentApi } from '@/lib/api'
import type { PaymentCommand } from '@/lib/models'
import { SourcePaymentMethod } from '@/lib/models'
import { useMutation, useQuery } from '@/lib/useQuery'
import { errorMessage } from '@/lib/http'
import s from './PaymentSettings.module.css'

// Lead Harbor pays out through these four methods only. The enum keeps the
// API's full list so legacy records still decode; we just don't offer the rest.
const methodOptions = [
  { label: 'Wire (international)', value: SourcePaymentMethod.WireInternational },
  { label: 'Wire (domestic)', value: SourcePaymentMethod.WireDomestic },
  { label: 'Direct deposit', value: SourcePaymentMethod.DirectDeposit },
  { label: 'PayPal', value: SourcePaymentMethod.PayPal },
]

/** Bank fields only make sense for the wire/deposit style methods (ACH kept for legacy records). */
const bankMethods = new Set<number>([
  SourcePaymentMethod.WireInternational,
  SourcePaymentMethod.WireDomestic,
  SourcePaymentMethod.DirectDeposit,
  SourcePaymentMethod.ACH,
])

const empty: PaymentCommand = {
  Id: 0,
  Rdate: new Date().toISOString(),
  Sourceid: 0,
  Userid: 0,
  PaymentMethod: SourcePaymentMethod.WireInternational,
  BenefName: '',
  BenefAddress: '',
  BenefCity: '',
  BenefState: '',
  BenefPostal: '',
  BenefCountry: '',
  AccType: '',
  AccAba: '',
  AccNumber: '',
  BankName: '',
  BankAddress: '',
  BankCity: '',
  BankState: '',
  BankPostal: '',
  BankCountry: '',
  IntermedAba: '',
  IntermedName: '',
  Instructions: '',
  BankIban: '',
}

export default function PaymentSettings() {
  const toast = useToast()
  const [form, setForm] = useState<PaymentCommand>(empty)

  const payment = useQuery(() => paymentApi.load(), [])

  useEffect(() => {
    const data = payment.data as unknown as Partial<PaymentCommand> | undefined
    if (!data) return
    // Merge over the defaults so a field the API omits stays a string, not undefined.
    setForm((current) => ({ ...current, ...data }))
  }, [payment.data])

  const save = useMutation(() => paymentApi.update(form), {
    onSuccess: () => {
      toast.success('Payment details saved')
      payment.refresh()
    },
    onError: (e) => toast.error(errorMessage(e, 'Could not save your payment details')),
  })

  const set =
    (key: keyof PaymentCommand) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }))

  const showBank = bankMethods.has(form.PaymentMethod)

  return (
    <Card title="Payment details">
      {payment.loading ? (
        <Skeleton rows={8} />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void save.run(undefined as never)
          }}
        >
          <section className={s.section}>
            <Field label="Payment method" hint="How you want your payouts sent">
              <Select
                options={methodOptions}
                value={form.PaymentMethod}
                onChange={(e) => setForm((f) => ({ ...f, PaymentMethod: Number(e.target.value) }))}
              />
            </Field>
          </section>

          <section className={s.section}>
            <h3 className={s.sectionTitle}>Beneficiary</h3>

            <div className={s.row2}>
              <Field label="Beneficiary name">
                <Input value={form.BenefName} onChange={set('BenefName')} />
              </Field>
              <Field label="Beneficiary address">
                <Input value={form.BenefAddress} onChange={set('BenefAddress')} />
              </Field>
            </div>

            <div className={s.row4}>
              <Field label="City">
                <Input value={form.BenefCity} onChange={set('BenefCity')} />
              </Field>
              <Field label="State">
                <Input value={form.BenefState} onChange={set('BenefState')} />
              </Field>
              <Field label="Postal code">
                <Input value={form.BenefPostal} onChange={set('BenefPostal')} />
              </Field>
              <Field label="Country">
                <Input value={form.BenefCountry} onChange={set('BenefCountry')} />
              </Field>
            </div>
          </section>

          {showBank && (
            <section className={s.section}>
              <h3 className={s.sectionTitle}>Bank</h3>

              <div className={s.row3}>
                <Field label="Bank name">
                  <Input value={form.BankName} onChange={set('BankName')} />
                </Field>
                <Field label="Account type">
                  <Input value={form.AccType} onChange={set('AccType')} />
                </Field>
                <Field label="Account number">
                  <Input value={form.AccNumber} onChange={set('AccNumber')} />
                </Field>
              </div>

              <div className={s.row3}>
                <Field label="ABA / routing">
                  <Input value={form.AccAba} onChange={set('AccAba')} />
                </Field>
                <Field label="IBAN" hint="International wires">
                  <Input value={form.BankIban} onChange={set('BankIban')} />
                </Field>
                <Field label="Intermediary ABA" hint="Only if your bank requires one">
                  <Input value={form.IntermedAba} onChange={set('IntermedAba')} />
                </Field>
              </div>

              <div className={s.row2}>
                <Field label="Intermediary bank">
                  <Input value={form.IntermedName} onChange={set('IntermedName')} />
                </Field>
                <Field label="Bank address">
                  <Input value={form.BankAddress} onChange={set('BankAddress')} />
                </Field>
              </div>

              <div className={s.row4}>
                <Field label="Bank city">
                  <Input value={form.BankCity} onChange={set('BankCity')} />
                </Field>
                <Field label="Bank state">
                  <Input value={form.BankState} onChange={set('BankState')} />
                </Field>
                <Field label="Bank postal">
                  <Input value={form.BankPostal} onChange={set('BankPostal')} />
                </Field>
                <Field label="Bank country">
                  <Input value={form.BankCountry} onChange={set('BankCountry')} />
                </Field>
              </div>
            </section>
          )}

          <section className={s.section}>
            <Field
              label="Additional instructions"
              hint="Anything our finance team should know about this account"
            >
              <Textarea rows={3} value={form.Instructions} onChange={set('Instructions')} />
            </Field>
          </section>

          <div className={s.actions}>
            <Button type="submit" variant="primary" loading={save.pending}>
              Save payment details
            </Button>
          </div>
        </form>
      )}
    </Card>
  )
}
