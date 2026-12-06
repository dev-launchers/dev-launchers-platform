import {
  AlertCircle,
  BellRing,
  CheckCircle,
  ExternalLink,
  Megaphone,
  X,
} from 'lucide-react';
import * as React from 'react';
import { tv, type VariantProps } from 'tailwind-variants';

/*
 * Sizes and colors are measured from the Figma toast component (1x):
 * 2px borders, 8px radius, 24px padding, 48px close button and action
 * buttons, 12px/16px body text at 80% opacity.
 *
 * Each variant uses five colors:
 *   background · light (card border, × and secondary-button text)
 *   text (title, icon, body) · accent (× / secondary border, primary fill)
 *   dark (primary-button border)
 */
const toastStyles = tv({
  slots: {
    // Wraps so the action buttons drop below the text on narrow toasts
    wrapper:
      'flex w-full flex-wrap items-start gap-x-6 gap-y-4 rounded-lg border-2 p-6 text-left font-nunito-sans shadow-lg',
    content: 'flex min-w-[16rem] flex-1 basis-0 flex-col gap-3',
    header: 'flex items-center gap-2',
    iconStyle: 'h-6 w-6 flex-shrink-0',
    titleStyle: 'font-abel text-xl leading-tight',
    message: 'text-xs leading-4 opacity-80',
    actionsStyle: 'ml-auto flex flex-shrink-0 items-end gap-5 self-end',
    secondaryButton:
      'h-12 rounded-lg border-2 bg-transparent px-6 text-sm transition-opacity hover:opacity-80',
    primaryButton:
      'h-12 rounded-lg border-2 px-6 text-sm transition-opacity hover:opacity-80',
    closeButton:
      'flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg border-2 bg-transparent transition-opacity hover:opacity-80',
  },
  variants: {
    variant: {
      info: {
        wrapper: 'border-[#9FDDD7] bg-[#08211E] text-[#EAF8F6]',
        secondaryButton: 'border-[#73CEC5] text-[#9FDDD7]',
        primaryButton: 'border-[#2EB6A9] bg-[#73CEC5] text-[#08211E]',
        closeButton: 'border-[#73CEC5] text-[#9FDDD7]',
      },
      success: {
        wrapper: 'border-[#A7E2AA] bg-[#0A1E0B] text-[#ECF9ED]',
        secondaryButton: 'border-[#7FD483] text-[#A7E2AA]',
        primaryButton: 'border-[#3AAE40] bg-[#7FD483] text-[#0A1E0B]',
        closeButton: 'border-[#7FD483] text-[#A7E2AA]',
      },
      error: {
        wrapper: 'border-[#E29898] bg-[#1F0A0A] text-[#F9ECEC]',
        secondaryButton: 'border-[#D47F7F] text-[#E29898]',
        primaryButton: 'border-[#BE5555] bg-[#D47F7F] text-[#1F0A0A]',
        closeButton: 'border-[#D47F7F] text-[#E29898]',
      },
      warning: {
        wrapper: 'border-[#F5E78E] bg-[#272202] text-[#FDFAE7]',
        secondaryButton: 'border-[#F0DC5B] text-[#F5E78E]',
        primaryButton: 'border-[#E9CB0A] bg-[#F0DC5B] text-[#272202]',
        closeButton: 'border-[#F0DC5B] text-[#F5E78E]',
      },
      link: {
        wrapper: 'border-[#BD9CDE] bg-[#1F0F2E] text-[#D9CBE6]',
        secondaryButton: 'border-[#A681CA] text-[#BD9CDE]',
        primaryButton: 'border-[#7339AC] bg-[#A681CA] text-[#1F0F2E]',
        closeButton: 'border-[#A681CA] text-[#BD9CDE]',
      },
      neutral: {
        wrapper: 'border-[#E0DBDC] bg-[#000000] text-[#F0EDEE]',
        message: 'text-[#FFFFFF]',
        secondaryButton: 'border-[#C5BFBF] text-[#E0DBDC]',
        primaryButton: 'border-[#676767] bg-[#C5BFBF] text-[#000000]',
        closeButton: 'border-[#C5BFBF] text-[#E0DBDC]',
      },
    },
  },
  defaultVariants: {
    variant: 'info',
  },
});

type ToastVariant = NonNullable<VariantProps<typeof toastStyles>['variant']>;

const defaultIcons: Record<ToastVariant, React.ElementType> = {
  info: BellRing,
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertCircle,
  link: ExternalLink,
  neutral: Megaphone,
};

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastProps extends VariantProps<typeof toastStyles> {
  title: React.ReactNode;
  /** Body text */
  children?: React.ReactNode;
  /** Replaces the variant's default icon */
  icon?: React.ReactNode;
  /** Shows the close (×) button when there are no actions */
  onClose?: () => void;
  /** Optional secondary (outlined) and primary (filled) buttons */
  secondaryAction?: ToastAction;
  primaryAction?: ToastAction;
  className?: string;
}

const Toast: React.FC<ToastProps> = ({
  variant = 'info',
  title,
  children,
  icon,
  onClose,
  secondaryAction,
  primaryAction,
  className,
}) => {
  const styles = toastStyles({ variant });
  const Icon = defaultIcons[variant];
  const hasActions = Boolean(secondaryAction || primaryAction);

  // Buttons inside a clickable toast shouldn't also trigger the toast's click
  const handle = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <div
      role="alert"
      aria-live="polite"
      className={styles.wrapper({ class: className })}
    >
      <div className={styles.content()}>
        <div className={styles.header()}>
          {icon ?? <Icon className={styles.iconStyle()} aria-hidden />}
          <span className={styles.titleStyle()}>{title}</span>
        </div>
        {children && <div className={styles.message()}>{children}</div>}
      </div>

      {hasActions ? (
        <div className={styles.actionsStyle()}>
          {secondaryAction && (
            <button
              type="button"
              className={styles.secondaryButton()}
              onClick={handle(secondaryAction.onClick)}
            >
              {secondaryAction.label}
            </button>
          )}
          {primaryAction && (
            <button
              type="button"
              className={styles.primaryButton()}
              onClick={handle(primaryAction.onClick)}
            >
              {primaryAction.label}
            </button>
          )}
        </div>
      ) : (
        onClose && (
          <button
            type="button"
            aria-label="Dismiss notification"
            className={styles.closeButton()}
            onClick={handle(onClose)}
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        )
      )}
    </div>
  );
};

export default Toast;
