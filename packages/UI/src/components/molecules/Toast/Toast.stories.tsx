import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import Toast from './Toast';

const noop = () => undefined;

const message =
  "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s.";

const meta: Meta<typeof Toast> = {
  title: 'Molecules/Toast',
  component: Toast,
  args: {
    title: 'Notification Title:',
    children: message,
    variant: 'info',
    onClose: noop,
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['info', 'success', 'error', 'warning', 'link', 'neutral'],
    },
  },
  // In-app toast width; FigmaComparison overrides it
  decorators: [
    (Story, { parameters }) => (
      <div style={{ maxWidth: parameters.toastWidth ?? 480 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Toast>;

export const Dismissible: Story = {};

export const WithActions: Story = {
  args: {
    onClose: undefined,
    secondaryAction: { label: 'Button Text', onClick: noop },
    primaryAction: { label: 'Button Text', onClick: noop },
  },
};

const variants = [
  'info',
  'success',
  'error',
  'warning',
  'link',
  'neutral',
] as const;

export const AllVariants: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      {variants.map((variant) => (
        <Toast key={variant} {...args} variant={variant} />
      ))}
    </div>
  ),
};

/** Figma's frame at its drawn size (960px): compare side by side with the design */
export const FigmaComparison: Story = {
  parameters: { toastWidth: 1940, layout: 'fullscreen' },
  render: (args) => (
    <div className="grid grid-cols-[960px_960px] gap-6 p-6">
      {variants.map((variant) => (
        <React.Fragment key={variant}>
          <Toast {...args} variant={variant} />
          <Toast
            {...args}
            variant={variant}
            onClose={undefined}
            secondaryAction={{ label: 'Button Text', onClick: noop }}
            primaryAction={{ label: 'Button Text', onClick: noop }}
          />
        </React.Fragment>
      ))}
    </div>
  ),
};

export const CommentNotification: Story = {
  args: {
    title: 'New comment on your idea',
    children: (
      <>
        <strong>tester2</strong> commented on <strong>"DevSocials"</strong>:
        This looks great, have you thought about adding a mobile app?
      </>
    ),
  },
};
