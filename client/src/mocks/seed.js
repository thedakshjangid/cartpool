// Mirrors server/src/db.js seed (feature/api 0657b5b) so both modes log in the same way.
export const MOCK_PASSWORD = 'CartPoolDemo1!';

export const hostels = {
  'hostel-a': { id: 'hostel-a', name: 'Hostel A', code: 'A' },
  'hostel-b': { id: 'hostel-b', name: 'Hostel B', code: 'B' },
};

export const products = [
  { id: 'grocery-pack', name: 'Grocery pack', category: 'Staples', unit: '1 pack', pricePaise: 16900 },
  { id: 'noodles', name: 'Noodles', category: 'Snacks', unit: '1 pack', pricePaise: 3000 },
  { id: 'milk', name: 'Milk', category: 'Dairy', unit: '500 ml', pricePaise: 3500 },
  { id: 'bread', name: 'Bread', category: 'Bakery', unit: '1 pack', pricePaise: 4000 },
  { id: 'eggs', name: 'Eggs', category: 'Staples', unit: '6 pcs', pricePaise: 4800 },
  { id: 'rice', name: 'Rice', category: 'Staples', unit: '1 kg', pricePaise: 8000 },
  { id: 'apples', name: 'Apples', category: 'Fruit', unit: '500 g', pricePaise: 9900 },
  { id: 'bananas', name: 'Bananas', category: 'Fruit', unit: '6 pcs', pricePaise: 5000 },
  { id: 'biscuits', name: 'Biscuits', category: 'Snacks', unit: '1 pack', pricePaise: 2000 },
  { id: 'curd', name: 'Curd', category: 'Dairy', unit: '500 g', pricePaise: 6000 },
];

export function seedState(now = Date.now()) {
  return {
    users: [
      { id: 'user-asha', name: 'Asha', email: 'asha@example.test', password: MOCK_PASSWORD, hostelId: 'hostel-a' },
      { id: 'user-ravi', name: 'Ravi', email: 'ravi@example.test', password: MOCK_PASSWORD, hostelId: 'hostel-a' },
      { id: 'user-sana', name: 'Sana', email: 'sana@example.test', password: MOCK_PASSWORD, hostelId: 'hostel-b' },
    ],
    carts: [
      {
        id: 'cart1',
        title: 'Evening snacks',
        pickup: 'Hostel A reception',
        hostId: 'user-asha',
        hostelId: 'hostel-a',
        inviteCode: 'demoA12345',
        status: 'open',
        version: 1,
        createdAt: new Date(now).toISOString(),
        deadline: new Date(now + 15 * 60000).toISOString(),
        paymentDeadline: null,
        quoteId: null,
        frozen: null,
        participants: [
          { userId: 'user-asha', items: [{ productId: 'grocery-pack', name: 'Grocery pack', qty: 1, pricePaise: 16900 }], confirmed: false },
        ],
      },
    ],
    seq: 1,
  };
}
