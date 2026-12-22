import type { SmsMessage } from '../types';

export const STARTER_INBOX_MESSAGES: SmsMessage[] = [
  {
    id: 'welcome-tuktak',
    sender: 'টুকটাক',
    body: 'স্বাগতম টুকটাক-এ! ১৬০ অক্ষরের ছোট্ট একটা বার্তা লিখে লিংক পাঠাও প্রিয়জনকে—ঠিক ২০১১ সালের সেই বাটন ফোনের মতো।',
    timestamp: '22:11',
    dateLabel: '14 Oct 11',
    unread: true,
  },
  {
    id: 'roof-adda',
    sender: 'Rafiq',
    body: 'Current gese bhai! Chaad-e ay, darun batash boitese. Guitar ta niye ashish, shobai boshe achi. Deri korish na!',
    timestamp: '21:42',
    dateLabel: '14 Oct 11',
    unread: false,
  },
  {
    id: 'ammu-milk',
    sender: 'আম্মু',
    body: 'কোথায় তুই? রাত ৯টা বাজে। বাসায় আসার সময় মোড়ের দোকান থেকে এক প্যাকেট দুধ আর রুটি নিয়ে আসিস। সাবধানে আয়।',
    timestamp: '21:05',
    dateLabel: '14 Oct 11',
    unread: false,
  },
  {
    id: 'sms-pack',
    sender: 'Nabila',
    body: 'Amar 2 taka SMS pack rat 12 tay shesh hoye jabe! Kal Physics exam kichu pori nai. Tui ki ekhono jagso? Reply de!',
    timestamp: '23:48',
    dateLabel: '13 Oct 11',
    unread: false,
  },
  {
    id: 'tea-stall',
    sender: 'Sajib',
    body: 'Remember sitting at the corner tea stall counting our last 10 taka after coaching? Still my favorite evenings, dost.',
    timestamp: '19:20',
    dateLabel: '11 Oct 11',
    unread: false,
  },
];
