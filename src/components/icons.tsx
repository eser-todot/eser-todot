import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 22) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
});
const I = (d: React.ReactNode) => ({ size, ...p }: P) => <svg {...base(size)} {...p}>{d}</svg>;

/* Navigation */
export const IconHome = I(<><path d="M4.5 10.2 12 4.5l7.5 5.7v8.3a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1z" /><path d="M10 19.5v-5h4v5" /></>);
export const IconJournal = I(<><path d="M6 4.5h11.5a1 1 0 0 1 1 1v14H7a2 2 0 0 1-2-2v-12a1 1 0 0 1 1-1z" /><path d="M5 17.5a2 2 0 0 1 2-2h11.5M9 8.5h6" /></>);
export const IconPrayer = I(<><path d="M12 3.5c.5 3 2 4.5 5 5-3 .5-4.5 2-5 5-.5-3-2-4.5-5-5 3-.5 4.5-2 5-5z" /><path d="M5.5 20.5h13" /><path d="M8 17h8" /></>);
export const IconSettings = I(<><path d="M5 7h8M17 7h2M5 17h2M11 17h8" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>);

/* Actions */
export const IconPen = I(<><path d="M5 19l1-4L15.5 5.5a2.1 2.1 0 0 1 3 3L9 18z" /><path d="M13.5 7.5l3 3" /></>);
export const IconMic = I(<><rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M6 11.5a6 6 0 0 0 12 0M12 17.5v3" /></>);
export const IconStop = I(<rect x="7.5" y="7.5" width="9" height="9" rx="2" fill="currentColor" stroke="none" />);
export const IconPlay = I(<path d="M8.5 6.2v11.6a.6.6 0 0 0 .9.5l9.3-5.8a.6.6 0 0 0 0-1L9.4 5.7a.6.6 0 0 0-.9.5z" fill="currentColor" stroke="none" />);
export const IconPause = I(<><rect x="7.5" y="6" width="3" height="12" rx="1" fill="currentColor" stroke="none" /><rect x="13.5" y="6" width="3" height="12" rx="1" fill="currentColor" stroke="none" /></>);
export const IconRedo = I(<><path d="M5 12a7 7 0 1 0 2.1-5" /><path d="M5 4.5V8h3.5" /></>);
export const IconTrash = I(<path d="M5 7h14M10 11v5.5M14 11v5.5M6.5 7l.8 11.6a1 1 0 0 0 1 .9h7.4a1 1 0 0 0 1-.9L17.5 7M9.5 7V5h5v2" />);
export const IconClose = I(<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />);
export const IconBack = I(<path d="M9.5 5.5 16 12l-6.5 6.5" />);          /* RTL back = points right */
export const IconChevron = I(<path d="M14.5 6 8.5 12l6 6" />);            /* RTL forward = points left */
export const IconForward = I(<path d="M14.5 5.5 8 12l6.5 6.5" />);
export const IconCopy = I(<><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" /></>);
export const IconSearch = I(<><circle cx="11" cy="11" r="6" /><path d="m19.5 19.5-4.2-4.2" /></>);
export const IconBell = I(<><path d="M6.5 16V11a5.5 5.5 0 1 1 11 0v5l1.5 2h-14z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>);
export const IconDownload = I(<path d="M12 4.5v10.5M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />);
export const IconUpload = I(<path d="M12 15V4.5M7.5 9 12 4.5 16.5 9M5 19.5h14" />);
export const IconShare = I(<><path d="M12 15V4.5M8 8.5l4-4 4 4" /><path d="M6.5 11.5H6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1h-.5" /></>);
export const IconCalendar = I(<><rect x="4.5" y="5.5" width="15" height="14" rx="2" /><path d="M4.5 10h15M8.5 3.5v4M15.5 3.5v4" /></>);
export const IconLock = I(<><rect x="5.5" y="10.5" width="13" height="9.5" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>);
export const IconPhone = I(<><rect x="7" y="3.5" width="10" height="17" rx="2.5" /><path d="M11 17.5h2" /></>);
export const IconText = I(<path d="M5 7V5.5h14V7M12 5.5v13M9.5 18.5h5" />);
export const IconInfo = I(<><circle cx="12" cy="12" r="8" /><path d="M12 11v5M12 8h.01" /></>);
export const IconCheck = ({ size = 22, ...p }: P) => (
  <svg {...base(size)} strokeWidth={1.8} {...p}><path d="M5.5 12.5l4 4 9-9.5" /></svg>
);
export const IconAccessibility = I(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="7.6" r="1.3" fill="currentColor" stroke="none" /><path d="M7.5 10.2 12 11l4.5-.8M12 11v3.2M12 14.2l-2.3 3.8M12 14.2l2.3 3.8" /></>);
