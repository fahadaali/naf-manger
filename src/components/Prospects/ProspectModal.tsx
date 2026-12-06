import React, { useState } from 'react';
import { Attachment, ContactNumber, Prospect } from '../../types';
/* date-fns هنا لقيمة <input type="date"> وحدها: الوسم يقبل yyyy-MM-dd
   ولا يقبل غيرها، وهي صيغة نقل لا صيغة عرض. كل تاريخ يقرؤه المستخدم
   يمرّ بـ formatDate من naf-format. */
import { format } from 'date-fns';
import { useSettingList } from '../../lib/use-settings';
import ProfilePictureUpload from '../Common/ProfilePictureUpload';
import ProfileAvatar from '../Common/ProfileAvatar';
import AttachmentList from '../Common/AttachmentList';
import ContactNumbers from '../Common/ContactNumbers';
import ConflictWarning from '../Common/ConflictWarning';
import ProspectComments from './ProspectComments';
import { useAuth } from '../../contexts/AuthContext';
import { Money } from '@/registry/naf/currency/money';
import { formatDate, formatPhone } from '@/registry/naf/lib/format';
import { clientTypeLabel } from '../../lib/labels';
import { prospectStatusBadge } from '../../lib/status-badges';
import { Dialog, DialogContent, DialogTitle } from '@/registry/naf/ui/dialog';
import { Textarea } from '@/registry/naf/ui/textarea';
import { Select } from '@/registry/naf/ui/select';
import { Input } from '@/registry/naf/ui/input';
import { Button } from '@/registry/naf/ui/button';
import { Badge } from '@/registry/naf/ui/badge';
import UnitInput from '../Common/UnitInput';
import { FieldMessage } from '@/registry/naf/ui/field';

interface ProspectModalProps {
  prospect?: Prospect;
  onClose: () => void;
  onSave?: (prospectData: Partial<Prospect>) => void;
  isEditing?: boolean;
}

export default function ProspectModal({ prospect, onClose, onSave, isEditing = false }: ProspectModalProps) {
  const { hasPermission } = useAuth();
  const [formData, setFormData] = useState({
    fullName: prospect?.fullName || '',
    idNumber: prospect?.idNumber || '',
    idType: prospect?.idType || '',
    phone: prospect?.phone || '',
    email: prospect?.email || '',
    clientType: prospect?.clientType || 'individual',
    prospectStatus: prospect?.prospectStatus || 'جديد',
    notes: prospect?.notes || '',
    commercialRegister: prospect?.commercialRegister || '',
    legalRepresentativeName: prospect?.legalRepresentative?.name || '',
    legalRepresentativeId: prospect?.legalRepresentative?.idNumber || '',
    legalRepresentativeContact: prospect?.legalRepresentative?.contact || '',
    source: prospect?.source || '',
    expectedValue: prospect?.expectedValue?.toString() || '',
    followUpDate: prospect?.followUpDate ? format(prospect.followUpDate, 'yyyy-MM-dd') : '',
    assignedTo: prospect?.assignedTo || '',
    profilePicture: prospect?.profilePicture || ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // قائمةٌ لا نصّ، فخارج `formData` الذي يقبل النصّ وحده.
  const [attachments, setAttachments] = useState<Attachment[]>(prospect?.attachments ?? []);
  const [contacts, setContacts] = useState<ContactNumber[]>(prospect?.contacts ?? []);

  /* من «تكوين النظام» لا من `mockSystemSettings` — ملفّ العيّنات. فحالةٌ
     أو مصدرٌ يُضاف من الإعدادات يظهر هنا، وهو الموضع الوحيد لاستعماله. */
  const clientTypes = useSettingList('clientTypes', formData.clientType);
  const prospectStatuses = useSettingList('prospectStatuses', formData.prospectStatus);
  const prospectSources = useSettingList('prospectSources', formData.source);
  const idTypes = useSettingList('idTypes', formData.idType);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'الاسم الكامل مطلوب';
    }

    /* ورقمُ الهوية اختياريّ كما في العملاء — والمحتمل يصير عميلاً، فشرطٌ
       هنا وغيابُه هناك يجعل التحويل يمرّ بما لا يمرّ به الإنشاء. */

    if (!formData.phone.trim()) {
      newErrors.phone = 'رقم الجوال مطلوب';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'البريد الإلكتروني مطلوب';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'أدخل بريداً إلكترونياً صحيحاً';
    }

    if (formData.clientType === 'company' && !formData.commercialRegister.trim()) {
      newErrors.commercialRegister = 'السجل التجاري مطلوب للشركات';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    const prospectData: Partial<Prospect> = {
      fullName: formData.fullName,
      idNumber: formData.idNumber.trim() || undefined,
      idType: formData.idType || undefined,
      contacts,
      phone: formData.phone,
      email: formData.email,
      clientType: formData.clientType as Prospect['clientType'],
      prospectStatus: formData.prospectStatus,
      notes: formData.notes,
      joinDate: prospect?.joinDate || new Date(),
      attachments,
      profilePicture: formData.profilePicture || undefined,
      source: formData.source,
      expectedValue: formData.expectedValue ? parseFloat(formData.expectedValue) : undefined,
      followUpDate: formData.followUpDate ? new Date(formData.followUpDate) : undefined,
      assignedTo: formData.assignedTo || undefined
    };

    if (formData.clientType === 'company') {
      prospectData.commercialRegister = formData.commercialRegister;
      if (formData.legalRepresentativeName) {
        prospectData.legalRepresentative = {
          name: formData.legalRepresentativeName,
          idNumber: formData.legalRepresentativeId,
          contact: formData.legalRepresentativeContact
        };
      }
    }

    onSave?.(prospectData);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  if (!isEditing && prospect) {
    // View mode
    return (
      <Dialog open onOpenChange={(next) => { if (!next) onClose(); }}>
        <DialogContent className="max-w-full sm:max-w-4xl max-h-full overflow-y-auto p-0">
          <div className="flex items-center justify-between p-6 border-b">
            <DialogTitle className="text-lg sm:text-xl font-bold">تفاصيل العميل المحتمل</DialogTitle>
          </div>

          <div className="p-6 space-y-6">
            {/* Basic Information */}
            <div className="bg-muted rounded-lg p-4">
              <h3 className="text-lg font-semibold text-foreground mb-3">المعلومات الأساسية</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground">الاسم الكامل</label>
                  <p className="text-foreground">{prospect.fullName}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground">الصورة الشخصية</label>
                  <div className="mt-2">
                    <ProfileAvatar 
                      src={prospect.profilePicture} 
                      name={prospect.fullName} 
                      size="lg" 
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground">رقم الهوية</label>
                  <p className="text-foreground"><bdi>{prospect.idNumber}</bdi></p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground">رقم الجوال</label>
                  <p className="text-foreground"><bdi>{formatPhone(prospect.phone)}</bdi></p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground">البريد الإلكتروني</label>
                  <p className="text-foreground">{prospect.email}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground">تاريخ الإضافة</label>
                  <p className="text-foreground"><bdi>{formatDate(prospect.joinDate)}</bdi></p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground">نوع العميل</label>
                  <p className="text-foreground">{clientTypeLabel(prospect.clientType)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground">الحالة</label>
                  {(() => {
                    /* §٦ لا تقبل حالةً بالنصّ وحده. والخريطةُ في
                       `lib/status-badges.ts` — موضعٌ واحد تقرؤه البطاقةُ
                       وهذه النافذة. */
                    const { variant, Icon } = prospectStatusBadge(prospect.prospectStatus);
                    return (
                      <Badge variant={variant}>
                        <Icon aria-hidden="true" />
                        {prospect.prospectStatus}
                      </Badge>
                    );
                  })()}
                </div>
                {prospect.source && (
                  <div>
                    <label className="block text-sm font-medium text-foreground">مصدر العميل</label>
                    <p className="text-foreground">{prospect.source}</p>
                  </div>
                )}
              </div>

              {prospect.clientType === 'company' && prospect.legalRepresentative && (
                <div className="mt-4 pt-4 border-t">
                  <h4 className="font-medium text-foreground mb-2">الممثل القانوني</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground">الاسم</label>
                      <p className="text-foreground">{prospect.legalRepresentative.name}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground">رقم الهوية</label>
                      <p className="text-foreground"><bdi>{prospect.legalRepresentative.idNumber}</bdi></p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground">وسيلة التواصل</label>
                      <p className="text-foreground">{prospect.legalRepresentative.contact}</p>
                    </div>
                  </div>
                </div>
              )}

              {prospect.notes && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-foreground">الملاحظات</label>
                  <p className="text-foreground">{prospect.notes}</p>
                </div>
              )}

              <div className="mt-4">
                <label className="block text-sm font-medium text-foreground mb-2">المرفقات</label>
                <AttachmentList value={prospect.attachments ?? []} readOnly />
              </div>
            </div>

            {/* Prospect Specific Information */}
            <div className="bg-primary-soft rounded-lg p-4">
              <h3 className="text-lg font-semibold text-foreground mb-3">معلومات العميل المحتمل</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {prospect.expectedValue && (
                  <div>
                    <label className="block text-sm font-medium text-foreground">القيمة المتوقعة</label>
                    <p className="text-foreground"><Money value={prospect.expectedValue} /></p>
                  </div>
                )}
                {prospect.followUpDate && (
                  <div>
                    <label className="block text-sm font-medium text-foreground">موعد المتابعة</label>
                    <p className="text-foreground"><bdi>{formatDate(prospect.followUpDate)}</bdi></p>
                  </div>
                )}
              </div>
            </div>

            <ProspectComments prospectId={prospect.id} canComment={hasPermission('prospects', 'update')} />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Edit/Create mode
  return (
    <Dialog open onOpenChange={(next) => { if (!next) onClose(); }}>
        <DialogContent className="max-w-full sm:max-w-2xl max-h-full overflow-y-auto p-0">
        <div className="flex items-center justify-between p-6 border-b">
          <DialogTitle className="text-lg sm:text-xl font-bold">
            {prospect ? 'تعديل العميل المحتمل' : 'إضافة عميل محتمل جديد'}
          </DialogTitle>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Profile Picture Section */}
          <div className="flex justify-center">
            <ProfilePictureUpload
              currentPicture={formData.profilePicture}
              onPictureChange={(picture) => handleInputChange('profilePicture', picture || '')}
              size="lg"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                الاسم الكامل *
              </label>
              <Input
                type="text"
                value={formData.fullName}
                onChange={(e) => handleInputChange('fullName', e.target.value)}
               aria-invalid={!!errors.fullName} />
              {errors.fullName && (
                <FieldMessage tone="error" className="mt-1">{errors.fullName}</FieldMessage>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                رقم الهوية
              </label>
              <Input
                type="text"
                inputMode="numeric"
                value={formData.idNumber}
                onChange={(e) => handleInputChange('idNumber', e.target.value)}
                placeholder="اختياري"
               aria-invalid={!!errors.idNumber} />
              {errors.idNumber && (
                <FieldMessage tone="error" className="mt-1">{errors.idNumber}</FieldMessage>
              )}
            </div>

            {/* تعارضُ المصالح: أخصمٌ هذا في قضيةٍ لموكّلٍ عندنا؟ تنبيهٌ لا منع. */}
            <div className="md:col-span-2">
              <ConflictWarning name={formData.fullName} idNumber={formData.idNumber} ask="asOpponent" />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                نوع الهوية
              </label>
              <Select
                value={formData.idType}
                onChange={(e) => handleInputChange('idType', e.target.value)}
              >
                <option value="">غير محدّد</option>
                {idTypes.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                رقم الجوال *
              </label>
              <Input
                type="tel"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
               aria-invalid={!!errors.phone} />
              {errors.phone && (
                <FieldMessage tone="error" className="mt-1">{errors.phone}</FieldMessage>
              )}
            </div>

            <div className="md:col-span-2">
              <ContactNumbers value={contacts} onChange={setContacts} />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                البريد الإلكتروني *
              </label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
               aria-invalid={!!errors.email} />
              {errors.email && (
                <FieldMessage tone="error" className="mt-1">{errors.email}</FieldMessage>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                نوع العميل
              </label>
              <Select
                value={formData.clientType}
                onChange={(e) => handleInputChange('clientType', e.target.value)}
              >
                {clientTypes.map((type) => (
                  <option key={type} value={type}>{clientTypeLabel(type)}</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                حالة العميل المحتمل
              </label>
              <Select
                value={formData.prospectStatus}
                onChange={(e) => handleInputChange('prospectStatus', e.target.value)}
              >
                {prospectStatuses.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                مصدر العميل
              </label>
              <Select
                value={formData.source}
                onChange={(e) => handleInputChange('source', e.target.value)}
              >
                <option value="">اختر المصدر</option>
                {prospectSources.map((source) => (
                  <option key={source} value={source}>{source}</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                القيمة المتوقعة
              </label>
              <UnitInput
                unit="riyal"
                type="number"
                value={formData.expectedValue}
                onChange={(e) => handleInputChange('expectedValue', e.target.value)}
                placeholder="0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                موعد المتابعة
              </label>
              <Input
                type="date"
                value={formData.followUpDate}
                onChange={(e) => handleInputChange('followUpDate', e.target.value)}
              />
            </div>
          </div>

          {formData.clientType === 'company' && (
            <div className="space-y-4 p-4 bg-primary-soft rounded-lg">
              <h4 className="font-medium text-foreground">معلومات الشركة</h4>
              
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  السجل التجاري *
                </label>
                <Input
                  type="text"
                  value={formData.commercialRegister}
                  onChange={(e) => handleInputChange('commercialRegister', e.target.value)}
                 aria-invalid={!!errors.commercialRegister} />
                {errors.commercialRegister && (
                  <FieldMessage tone="error" className="mt-1">{errors.commercialRegister}</FieldMessage>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    اسم الممثل القانوني
                  </label>
                  <Input
                    type="text"
                    value={formData.legalRepresentativeName}
                    onChange={(e) => handleInputChange('legalRepresentativeName', e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    رقم هوية الممثل القانوني
                  </label>
                  <Input
                    type="text"
                    value={formData.legalRepresentativeId}
                    onChange={(e) => handleInputChange('legalRepresentativeId', e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    وسيلة التواصل
                  </label>
                  <Input
                    type="text"
                    value={formData.legalRepresentativeContact}
                    onChange={(e) => handleInputChange('legalRepresentativeContact', e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              الملاحظات
            </label>
            <Textarea
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              rows={3}
              placeholder="ملاحظات إضافية"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              المرفقات
            </label>
            <AttachmentList value={attachments} onChange={setAttachments} />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" onClick={onClose} variant="ghost">
              إلغاء
            </Button>
            <Button type="submit">
              {prospect ? 'حفظ التغييرات' : 'إضافة العميل المحتمل'}
            </Button>
          </div>
        </form>
      </DialogContent>
      </Dialog>
  );
}