'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import {
  UserPlus,
  Pencil,
  Trash2,
  Mail,
  Phone,
  BookOpen,
  Search,
  Users,
  Download,
  Upload,
  Camera,
  UserCircle,
  Loader2,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { t } from '@/lib/i18n';
import type { Teacher } from '@/lib/types';
import { apiCreateTeacher, apiUpdateTeacher, apiDeleteTeacher } from '@/lib/data-sync';
import { fileToCompactDataUrl } from '@/lib/image-utils';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { exportToCSV } from '@/lib/csv-export';
import { TEACHER_IMPORT_COLUMNS } from '@/lib/csv-import';
import ImportDialog from '@/components/dashboard/import-dialog';

// shadcn/ui
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STATUS_MAP: Record<Teacher['status'], { label: string; className: string }> = {
  active: {
    label: 'نشط',
    className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20',
  },
  inactive: {
    label: 'غير نشط',
    className: 'bg-rose-500/15 text-rose-400 border-rose-500/20 hover:bg-rose-500/20',
  },
};

const PERMISSION_MAP: Record<Teacher['permissions'], { label: string; className: string }> = {
  admin: {
    label: 'مدير',
    className: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
  },
  teacher: {
    label: 'معلم',
    className: 'bg-sky-500/15 text-sky-400 border-sky-500/20',
  },
  supervisor: {
    label: 'مشرف',
    className: 'bg-violet-500/15 text-violet-400 border-violet-500/20',
  },
};

const FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'active', label: 'نشط' },
  { value: 'inactive', label: 'غير نشط' },
];

const PERMISSION_OPTIONS: { value: Teacher['permissions']; label: string }[] = [
  { value: 'admin', label: 'مدير' },
  { value: 'teacher', label: 'معلم' },
  { value: 'supervisor', label: 'مشرف' },
];

// ---------------------------------------------------------------------------
// Mock Data – 8 Arabic teacher names
// ---------------------------------------------------------------------------

const INITIAL_TEACHERS: Teacher[] = [
  {
    id: 'tch-001',
    name: 'محمد بن عبدالله السالم',
    subject: 'الرياضيات',
    status: 'active',
    permissions: 'teacher',
    avatar: '',
    email: 'm.salem@auralab.edu',
    phone: '0501234567',
    createdAt: '2024-09-01T08:00:00.000Z',
    updatedAt: '2024-09-01T08:00:00.000Z',
    classNames: ['الصف الأول أ', 'الصف الثاني ب'],
  },
  {
    id: 'tch-002',
    name: 'فاطمة علي الحربي',
    subject: 'اللغة العربية',
    status: 'active',
    permissions: 'supervisor',
    avatar: '',
    email: 'f.harbi@auralab.edu',
    phone: '0502345678',
    createdAt: '2024-09-01T08:00:00.000Z',
    updatedAt: '2024-09-02T10:00:00.000Z',
    classNames: ['الصف الأول أ', 'الصف الثالث أ'],
  },
  {
    id: 'tch-003',
    name: 'خالد إبراهيم الدوسري',
    subject: 'العلوم',
    status: 'active',
    permissions: 'teacher',
    avatar: '',
    email: 'k.dosari@auralab.edu',
    phone: '0503456789',
    createdAt: '2024-09-01T08:00:00.000Z',
    updatedAt: '2024-09-03T14:00:00.000Z',
    classNames: ['الصف الثاني أ'],
  },
  {
    id: 'tch-004',
    name: 'نورة سعد القحطاني',
    subject: 'اللغة الإنجليزية',
    status: 'inactive',
    permissions: 'teacher',
    avatar: '',
    email: 'n.qahtani@auralab.edu',
    phone: '0504567890',
    createdAt: '2024-09-01T08:00:00.000Z',
    updatedAt: '2024-10-15T09:00:00.000Z',
    classNames: ['الصف الأول ب'],
  },
  {
    id: 'tch-005',
    name: 'عبدالرحمن يوسف الشمري',
    subject: 'التربية الإسلامية',
    status: 'active',
    permissions: 'admin',
    avatar: '',
    email: 'a.shamri@auralab.edu',
    phone: '0505678901',
    createdAt: '2024-09-01T08:00:00.000Z',
    updatedAt: '2024-09-10T11:00:00.000Z',
    classNames: ['الصف الثاني ب', 'الصف الثالث أ', 'الصف الثالث ب'],
  },
  {
    id: 'tch-006',
    name: 'سارة ماجد المطيري',
    subject: 'التربية الفنية',
    status: 'active',
    permissions: 'teacher',
    avatar: '',
    email: 's.mutairi@auralab.edu',
    phone: '0506789012',
    createdAt: '2024-09-01T08:00:00.000Z',
    updatedAt: '2024-09-20T13:00:00.000Z',
    classNames: ['الصف الأول أ', 'الصف الثاني أ'],
  },
  {
    id: 'tch-007',
    name: 'سلطان فهد العتيبي',
    subject: 'الفيزياء',
    status: 'inactive',
    permissions: 'supervisor',
    avatar: '',
    email: 's.otaibi@auralab.edu',
    phone: '0507890123',
    createdAt: '2024-09-01T08:00:00.000Z',
    updatedAt: '2024-11-01T10:00:00.000Z',
    classNames: ['الصف الثالث ب'],
  },
  {
    id: 'tch-008',
    name: 'هند تركي الزهراني',
    subject: 'الرياضيات',
    status: 'active',
    permissions: 'teacher',
    avatar: '',
    email: 'h.zahrani@auralab.edu',
    phone: '0508901234',
    createdAt: '2024-09-01T08:00:00.000Z',
    updatedAt: '2024-09-15T08:00:00.000Z',
    classNames: ['الصف الثاني ب', 'الصف الثالث أ'],
  },
];

// ---------------------------------------------------------------------------
// Helper: initials from Arabic name
// ---------------------------------------------------------------------------

function getInitials(name: string): string {
  // Strip the Arabic definite article so 'الرشيدي' contributes 'ر' not 'ا'
  const words = name.trim().split(/\s+/).filter(Boolean);
  const stripped = words.map((w) =>
    w.startsWith('ال') && w.length > 3 ? w.slice(2) : w
  );
  if (stripped.length >= 2) {
    return stripped[0].charAt(0) + stripped[1].charAt(0);
  }
  return name.charAt(0);
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

/** Status badge */
function TeacherStatusBadge({ status }: { status: Teacher['status'] }) {
  const config = STATUS_MAP[status];
  return (
    <Badge
      variant="outline"
      className={cn('text-xs font-medium px-2.5 py-0.5 rounded-full', config.className)}
    >
      <span
        className={cn('inline-block h-1.5 w-1.5 rounded-full', {
          'bg-emerald-400': status === 'active',
          'bg-rose-400': status === 'inactive',
        })}
      />
      {config.label}
    </Badge>
  );
}

/** Permission badge */
function PermissionBadge({ permissions }: { permissions: Teacher['permissions'] }) {
  const config = PERMISSION_MAP[permissions];
  return (
    <Badge
      variant="outline"
      className={cn('text-xs font-medium px-2 py-0.5 rounded-full', config.className)}
    >
      {config.label}
    </Badge>
  );
}

/** Empty state */
function EmptyState({ onAdd }: { onAdd: () => void }) {
  const locale = useAppStore((s) => s.locale);
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="flex items-center justify-center h-20 w-20 rounded-2xl bg-white/[0.03] border border-white/[0.06] mb-6">
        <Users className="h-10 w-10 text-slate-500" />
      </div>
      <h3 className="text-lg font-semibold text-slate-300 mb-2">
        لا يوجد معلمون حالياً
      </h3>
      <p className="text-sm text-muted-foreground mb-6 text-center max-w-sm">
        ابدأ بإضافة معلمين جدد إلى النظام لإدارة بياناتهم وتوزيعهم على الصفوف
      </p>
      <Button
        onClick={onAdd}
        className="bg-emerald-500/90 hover:bg-emerald-500 text-white border-transparent font-semibold gap-2 rounded-lg px-6"
      >
        <UserPlus className="h-4 w-4" />
        {t('crud.addTeacher', locale)}
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Teacher Card
// ---------------------------------------------------------------------------

function TeacherCard({
  teacher,
  onEdit,
  onDelete,
}: {
  teacher: Teacher;
  onEdit: (t: Teacher) => void;
  onDelete: (t: Teacher) => void;
}) {
  const locale = useAppStore((s) => s.locale);
  return (
    <div
      className="group card-interactive rounded-xl p-5 transition-all duration-200 hover:bg-white/[0.04] hover-glow-amber"
      style={{
        backgroundColor: 'rgba(255,255,255,0.02)',
        border: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {/* Top row: avatar + name + actions */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          {/* Avatar circle — photo when present, initials fallback */}
          {teacher.avatar ? (
            <img
              src={teacher.avatar}
              alt={teacher.name}
              className="h-12 w-12 rounded-full object-cover shrink-0 border border-[#D4A574]/15"
            />
          ) : (
            <div className="flex items-center justify-center h-12 w-12 rounded-full bg-gradient-to-br from-[#D4A574]/25 to-[#D4A574]/5 shrink-0 border border-[#D4A574]/15">
              <span className="text-base font-bold text-[#D4A574]">
                {getInitials(teacher.name)}
              </span>
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-100 truncate">
              {teacher.name}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
              <BookOpen className="h-3 w-3" />
              {teacher.subject}
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onEdit(teacher)}
            className="h-8 w-8 text-[#D4A574] hover:bg-[#D4A574]/10 rounded-lg"
            title={t('general.edit', locale)}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(teacher)}
            className="h-8 w-8 text-rose-400 hover:bg-rose-500/10 rounded-lg"
            title={t('general.delete', locale)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Contact info */}
      <div className="flex flex-col gap-2 mb-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Mail className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span className="truncate" dir="ltr">{teacher.email}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Phone className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span dir="ltr">{teacher.phone}</span>
        </div>
      </div>

      {/* Classes badges */}
      {teacher.classNames && teacher.classNames.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {teacher.classNames.slice(0, 3).map((cls, idx) => (
            <Badge
              key={idx}
              variant="outline"
              className="text-[10px] font-medium px-2 py-0 rounded-full bg-white/[0.03] border-white/[0.08] text-slate-400"
            >
              {cls}
            </Badge>
          ))}
          {teacher.classNames.length > 3 && (
            <Badge
              variant="outline"
              className="text-[10px] font-medium px-2 py-0 rounded-full bg-white/[0.03] border-white/[0.08] text-slate-500"
            >
              +{teacher.classNames.length - 3}
            </Badge>
          )}
        </div>
      )}

      {/* Bottom row: badges */}
      <div className="flex items-center justify-between pt-3 border-t border-white/[0.05]">
        <TeacherStatusBadge status={teacher.status} />
        <PermissionBadge permissions={teacher.permissions} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Add / Edit form – inner content (mounts only when dialog is open)
// ---------------------------------------------------------------------------

function TeacherFormContent({
  editingTeacher,
  onClose,
}: {
  editingTeacher: Teacher | null;
  onClose: () => void;
}) {
  const { addTeacher, updateTeacher, locale } = useAppStore();
  const isEditing = !!editingTeacher;
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  // Form state
  const [name, setName] = useState(editingTeacher?.name ?? '');
  const [subject, setSubject] = useState(editingTeacher?.subject ?? '');
  const [email, setEmail] = useState(editingTeacher?.email ?? '');
  const [phone, setPhone] = useState(editingTeacher?.phone ?? '');
  const [permissions, setPermissions] = useState<Teacher['permissions']>(
    editingTeacher?.permissions ?? 'teacher'
  );
  const [status, setStatus] = useState<Teacher['status']>(
    editingTeacher?.status ?? 'active'
  );
  const [avatar, setAvatar] = useState(editingTeacher?.avatar ?? '');
  const [saving, setSaving] = useState(false);

  /** ضغط الصورة المختارة ثم عرضها كمعاينة */
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const result = await fileToCompactDataUrl(file, { max: 256, quality: 0.82 });
    if (!result.ok || !result.dataUrl) {
      toast.error(t('studentForm.invalidImage', locale));
      return;
    }
    setAvatar(result.dataUrl);
    if (result.compressed) {
      toast.info(t('studentForm.imageCompressed', locale));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !subject.trim()) return;
    if (saving) return;

    const now = new Date().toISOString();
    setSaving(true);

    const payload = {
      name: name.trim(),
      subject: subject.trim(),
      email: email.trim(),
      phone: phone.trim(),
      permissions,
      status,
      avatar,
    };

    try {
      if (isEditing && editingTeacher) {
        // الحفظ في قاعدة البيانات أولاً؛ وعند الفشل نرجع للتحديث المحلي فقط
        const res = await apiUpdateTeacher(editingTeacher.id, payload);
        if (res.ok && res.data) {
          updateTeacher(editingTeacher.id, res.data);
        } else {
          updateTeacher(editingTeacher.id, { ...payload, updatedAt: now });
          if (res.message?.includes('مسجل')) toast.error(res.message);
        }
        toast.success('تم تحديث بيانات المعلم');
      } else {
        const res = await apiCreateTeacher(payload);
        if (res.ok && res.data) {
          addTeacher(res.data);
        } else if (res.message?.includes('مسجل')) {
          // بيانات مكررة — نبقي الحوار مفتوحاً ليصحح المستخدم الإدخال
          toast.error(res.message);
          setSaving(false);
          return;
        } else {
          const newTeacher: Teacher = {
            id: `tch-${Date.now()}`,
            ...payload,
            createdAt: now,
            updatedAt: now,
            classNames: [],
          };
          addTeacher(newTeacher);
        }
        toast.success('تم إضافة المعلم بنجاح');
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 mt-2">
      {/* Photo upload */}
      <div className="flex items-center gap-4">
        <div className="relative group shrink-0">
          {avatar ? (
            <img
              src={avatar}
              alt={name || 'صورة المعلم'}
              className="h-16 w-16 rounded-full object-cover border-2 border-[#D4A574]/40"
            />
          ) : (
            <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-br from-[#D4A574]/25 to-[#D4A574]/8 border-2 border-dashed border-[#D4A574]/30">
              <UserCircle className="h-8 w-8 text-[#D4A574]/70" />
            </div>
          )}
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
            aria-label={t('studentForm.changePhoto', locale)}
          >
            <Camera className="h-5 w-5 text-white" />
          </button>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="hidden"
          />
        </div>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            className="text-xs text-[#D4A574] hover:underline text-start"
          >
            {t('studentForm.uploadPhoto', locale)}
          </button>
          {avatar && (
            <button
              type="button"
              onClick={() => setAvatar('')}
              className="text-xs text-rose-400/80 hover:text-rose-400 hover:underline text-start"
            >
              {t('studentForm.removePhoto', locale)}
            </button>
          )}
          <span className="text-[10px] text-muted-foreground/60">{t('studentForm.photoHint', locale)}</span>
        </div>
      </div>

      {/* Name */}
      <div className="flex flex-col gap-2">
        <Label className="text-slate-300 text-sm">اسم المعلم الكامل</Label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثال: محمد بن عبدالله السالم"
          className="bg-white/[0.03] border-white/[0.08] text-slate-200 placeholder:text-muted-foreground/50 focus:border-[#D4A574]/50 focus:ring-[#D4A574]/20"
          required
        />
      </div>

      {/* Subject */}
      <div className="flex flex-col gap-2">
        <Label className="text-slate-300 text-sm">المادة الدراسية</Label>
        <Input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="مثال: الرياضيات"
          className="bg-white/[0.03] border-white/[0.08] text-slate-200 placeholder:text-muted-foreground/50 focus:border-[#D4A574]/50 focus:ring-[#D4A574]/20"
          required
        />
      </div>

      {/* Email & Phone row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label className="text-slate-300 text-sm">البريد الإلكتروني</Label>
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="البريد الإلكتروني"
            type="email"
            dir="ltr"
            className="bg-white/[0.03] border-white/[0.08] text-slate-200 placeholder:text-muted-foreground/50 focus:border-[#D4A574]/50 focus:ring-[#D4A574]/20"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-slate-300 text-sm">رقم الهاتف</Label>
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="050XXXXXXXX"
            dir="ltr"
            className="bg-white/[0.03] border-white/[0.08] text-slate-200 placeholder:text-muted-foreground/50 focus:border-[#D4A574]/50 focus:ring-[#D4A574]/20"
          />
        </div>
      </div>

      {/* Permissions & Status row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Permissions dropdown */}
        <div className="flex flex-col gap-2">
          <Label className="text-slate-300 text-sm">الصلاحيات</Label>
          <Select value={permissions} onValueChange={(val) => setPermissions(val as Teacher['permissions'])}>
            <SelectTrigger className="w-full bg-white/[0.03] border-white/[0.08] text-slate-200 focus:border-[#D4A574]/50 focus:ring-[#D4A574]/20">
              <SelectValue placeholder="اختر الصلاحيات" />
            </SelectTrigger>
            <SelectContent className="bg-[#1A1A24] border-white/[0.08]">
              {PERMISSION_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-slate-200 focus:bg-white/[0.05] focus:text-white">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Status dropdown */}
        <div className="flex flex-col gap-2">
          <Label className="text-slate-300 text-sm">الحالة</Label>
          <Select value={status} onValueChange={(val) => setStatus(val as Teacher['status'])}>
            <SelectTrigger className="w-full bg-white/[0.03] border-white/[0.08] text-slate-200 focus:border-[#D4A574]/50 focus:ring-[#D4A574]/20">
              <SelectValue placeholder="اختر الحالة" />
            </SelectTrigger>
            <SelectContent className="bg-[#1A1A24] border-white/[0.08]">
              <SelectItem value="active" className="text-slate-200 focus:bg-white/[0.05] focus:text-white">
                نشط
              </SelectItem>
              <SelectItem value="inactive" className="text-slate-200 focus:bg-white/[0.05] focus:text-white">
                غير نشط
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Actions */}
      <DialogFooter className="flex-row gap-3 sm:justify-start pt-2">
        <Button
          type="submit"
          disabled={saving}
          className="bg-emerald-500/90 hover:bg-emerald-500 text-white border-transparent font-semibold rounded-lg px-6 gap-2 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isEditing ? (
            <>
              <Pencil className="h-4 w-4" />
              {t('general.save', locale)}
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              {t('general.add', locale)}
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="border-white/[0.08] text-slate-300 hover:bg-white/[0.05] hover:text-white rounded-lg px-6"
        >
          {t('general.cancel', locale)}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Add / Edit teacher form dialog */
function TeacherFormDialog({
  open,
  onOpenChange,
  editingTeacher,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTeacher: Teacher | null;
}) {
  const locale = useAppStore((s) => s.locale);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-lg max-h-[90vh] overflow-y-auto"
        dir="rtl"
        style={{
          backgroundColor: '#1A1A24',
          border: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-white text-xl">
            {editingTeacher ? t('crud.editTeacher', locale) : t('crud.addTeacher', locale)}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {editingTeacher
              ? 'قم بتعديل بيانات المعلم المطلوبة ثم اضغط حفظ التغييرات'
              : 'أدخل بيانات المعلم الجديد لإضافته إلى النظام'}
          </DialogDescription>
        </DialogHeader>
        {open && (
          <TeacherFormContent
            editingTeacher={editingTeacher}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Delete confirmation dialog */
function DeleteTeacherDialog({
  teacher,
  open,
  onOpenChange,
}: {
  teacher: Teacher | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { deleteTeacher, addToTrash, locale } = useAppStore();

  const handleDelete = async () => {
    if (teacher) {
      addToTrash({
        id: `trash-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        itemType: 'teacher',
        itemId: teacher.id,
        itemName: teacher.name,
        deletedBy: 'المدير',
        dataJson: JSON.stringify(teacher),
        restoredAt: null,
        createdAt: new Date().toISOString(),
      });
      // حذف على الخادم بأفضل جهد؛ الحذف المحلي يتم دائماً لتبقى الواجهة مستجيبة
      // حتى عندما يكون الـ API غير متاح.
      apiDeleteTeacher(teacher.id).catch(() => undefined);
      deleteTeacher(teacher.id);
      toast.success('تم حذف المعلم');
      onOpenChange(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        dir="rtl"
        style={{
          backgroundColor: '#1A1A24',
          border: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="text-white text-lg">
            {t('general.confirmDelete', locale)}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-muted-foreground leading-relaxed">
            {t('general.deleteWarning', locale)}
            <br />
            <span className="font-semibold text-slate-200">{teacher?.name}</span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-row gap-3 sm:justify-start mt-2">
          <AlertDialogCancel
            className="border-white/[0.08] text-slate-300 hover:bg-white/[0.05] hover:text-white rounded-lg px-6 mt-0"
          >
            {t('general.cancel', locale)}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-rose-500 hover:bg-rose-600 text-white font-semibold rounded-lg px-6 gap-2"
          >
            <Trash2 className="h-4 w-4" />
            {t('general.delete', locale)}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

// Seeded-once guard: prevents demo teachers re-injection after the user clears all data.
let demoSeededThisSession_teachers = false;

export default function TeachersSection() {
  const { teachers, setTeachers, addTeacher, locale } = useAppStore();

  // Local UI state
  const [localSearch, setLocalSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Initialize mock data once
  const initialized = useRef(false);
  useEffect(() => {
    if (!demoSeededThisSession_teachers && teachers.length === 0) {
      demoSeededThisSession_teachers = true;
      initialized.current = true;
      setTeachers(INITIAL_TEACHERS);
    }
  }, []);  

  // Filtered & searched list
  const filteredTeachers = useMemo(() => {
    let result = [...teachers];

    // Status filter
    if (statusFilter !== 'all') {
      result = result.filter((t) => t.status === statusFilter);
    }

    // Search filter
    if (localSearch.trim()) {
      const query = localSearch.trim().toLowerCase();
      result = result.filter(
        (t) =>
          t.name.toLowerCase().includes(query) ||
          t.subject.toLowerCase().includes(query) ||
          t.email.toLowerCase().includes(query)
      );
    }

    return result;
  }, [teachers, statusFilter, localSearch]);

  // Handlers
  const handleAdd = () => {
    setSelectedTeacher(null);
    setFormOpen(true);
  };

  const handleEdit = (teacher: Teacher) => {
    setSelectedTeacher(teacher);
    setFormOpen(true);
  };

  const handleDelete = (teacher: Teacher) => {
    setSelectedTeacher(teacher);
    setDeleteOpen(true);
  };

  const handleImportTeachers = (data: Record<string, unknown>[]) => {
    const now = new Date().toISOString();
    data.forEach((row) => {
      const newTeacher: Teacher = {
        id: `tch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: String(row.name ?? ''),
        subject: String(row.subject ?? ''),
        status: (row.status as Teacher['status']) ?? 'active',
        permissions: (row.permissions as Teacher['permissions']) ?? 'teacher',
        avatar: '',
        email: String(row.email ?? ''),
        phone: String(row.phone ?? ''),
        createdAt: now,
        updatedAt: now,
        classNames: [],
      };
      addTeacher(newTeacher);
    });
  };

  const handleExportTeachers = () => {
    const exportData = teachers.map((t) => ({
      name: t.name,
      subject: t.subject,
      status: STATUS_MAP[t.status].label,
      permissions: PERMISSION_MAP[t.permissions].label,
      email: t.email || '',
      phone: t.phone || '',
    }));
    exportToCSV(exportData, 'teachers', [
      { key: 'name', label: 'الاسم' },
      { key: 'subject', label: 'المادة' },
      { key: 'status', label: 'الحالة' },
      { key: 'permissions', label: 'الصلاحية' },
      { key: 'email', label: 'البريد' },
      { key: 'phone', label: 'الهاتف' },
    ]);
    toast.success('تم تصدير بيانات المعلمين بنجاح');
  };

  return (
    <div className="flex flex-col gap-6" dir="rtl">
      {/* ── Page Title ── */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center h-10 w-10 rounded-xl bg-[#D4A574]/10">
            <Users className="h-5 w-5 text-[#D4A574]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight sm:text-3xl flex items-center gap-3">
              {t('sections.teachers', locale)}
              <Badge className="bg-[#D4A574]/15 text-[#D4A574] border-[#D4A574]/20 hover:bg-[#D4A574]/20 text-sm px-2.5 py-0.5 rounded-full font-semibold tabular-nums">
                {teachers.length}
              </Badge>
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {t('sections.teachersSub', locale)}
            </p>
          </div>
        </div>
      </div>

      {/* ── Action Bar ── */}
      <div
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl p-4"
        style={{
          backgroundColor: '#1A1A24',
          border: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {/* Add & Export buttons */}
        <div className="flex items-center gap-2">
          <Button
            onClick={handleAdd}
            className="bg-emerald-500/90 hover:bg-emerald-500 text-white border-transparent font-semibold gap-2 rounded-lg px-5 h-10 btn-shine"
          >
            <UserPlus className="h-4 w-4" />
            {t('crud.addTeacher', locale)}
          </Button>
          <Button
            variant="outline"
            onClick={() => setImportOpen(true)}
            className="border-[#D4A574]/30 text-[#D4A574] hover:bg-[#D4A574]/10 gap-2 rounded-lg px-4 h-10"
          >
            <Upload className="h-4 w-4" />
            استيراد CSV
          </Button>
          <Button
            variant="outline"
            onClick={handleExportTeachers}
            className="border-[#D4A574]/30 text-[#D4A574] hover:bg-[#D4A574]/10 gap-2 rounded-lg px-4 h-10 btn-amber-glow"
          >
            <Download className="h-4 w-4" />
            تصدير CSV
          </Button>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Search */}
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50 pointer-events-none" />
            <Input
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder={t('general.search', locale)}
              className="pr-10 w-full sm:w-72 bg-white/[0.03] border-white/[0.08] text-slate-200 placeholder:text-muted-foreground/50 focus:border-[#D4A574]/50 focus:ring-[#D4A574]/20 h-10"
            />
          </div>

          {/* Filter dropdown */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-36 bg-white/[0.03] border-white/[0.08] text-slate-200 focus:border-[#D4A574]/50 focus:ring-[#D4A574]/20 h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#1A1A24] border-white/[0.08]">
              {FILTER_OPTIONS.map((opt) => (
                <SelectItem
                  key={opt.value}
                  value={opt.value}
                  className="text-slate-200 focus:bg-white/[0.05] focus:text-white"
                >
                  {opt.value === 'all' ? t('general.all', locale) : opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ── Teachers Card Grid ── */}
      {filteredTeachers.length === 0 ? (
        <div
          className="rounded-xl"
          style={{
            backgroundColor: '#1A1A24',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <EmptyState onAdd={handleAdd} />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTeachers.map((teacher) => (
            <TeacherCard
              key={teacher.id}
              teacher={teacher}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* ── Dialogs ── */}
      <TeacherFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingTeacher={selectedTeacher}
      />

      <DeleteTeacherDialog
        teacher={selectedTeacher}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />

      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        type="teachers"
        columns={TEACHER_IMPORT_COLUMNS}
        onImport={handleImportTeachers}
        templateFilename="teachers-template"
      />
    </div>
  );
}
