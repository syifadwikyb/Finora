const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Finora API Documentation",
    version: "1.4.0",
    description:
      "Dokumentasi REST API untuk aplikasi manajemen keuangan pribadi Finora (Accounts, Categories, Transactions, Transfers, Dashboard, dan AI Chat Assistant).",
  },
  servers: [
    {
      url: "http://localhost:5000",
      description: "Local Development Server",
    },
  ],
  tags: [
    { name: "Health", description: "Cek status server & database" },
    { name: "Dashboard", description: "Ringkasan keuangan & ikhtisar" },
    { name: "Accounts", description: "Manajemen rekening bank, e-wallet, dan tunai" },
    { name: "Categories", description: "Manajemen kategori anggaran / amplop / universal" },
    { name: "Transactions", description: "Pencatatan pemasukan dan pengeluaran" },
    { name: "Transfers", description: "Pemindahan dana (Move Money)" },
    { name: "Allocations", description: "Manajemen target alokasi" },
    { name: "Calendar", description: "Ringkasan transaksi bulanan" },
    { name: "Tree", description: "Struktur hierarki akun & kategori" },
    { name: "Chat", description: "Asisten AI pembukuan Finora" },
  ],
  components: {
    parameters: {
      UserIdQuery: {
        name: "userId",
        in: "query",
        required: true,
        schema: { type: "string" },
        description: "Firebase User ID",
      },
      IdPath: {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "integer" },
        description: "ID resource",
      },
    },
    schemas: {
      ErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string", example: "Error message" },
        },
      },
      AccountInput: {
        type: "object",
        required: ["user_id", "name"],
        properties: {
          user_id: { type: "string", example: "firebase_uid_123" },
          name: { type: "string", example: "BCA" },
          type: { type: "string", example: "bank", enum: ["bank", "ewallet", "cash"] },
          account_number: { type: "string", nullable: true, example: "1234567890" },
          current_balance: { type: "number", example: 500000 },
        },
      },
      CategoryInput: {
        type: "object",
        required: ["user_id", "name"],
        properties: {
          user_id: { type: "string", example: "firebase_uid_123" },
          name: { type: "string", example: "Makanan" },
          account_id: {
            type: "integer",
            nullable: true,
            example: null,
            description: "Kosongkan (null) untuk kategori universal, atau isi ID akun untuk mode amplop",
          },
        },
      },
      TransactionInput: {
        type: "object",
        required: ["user_id", "title", "amount", "type", "category_id", "transaction_date"],
        properties: {
          user_id: { type: "string", example: "firebase_uid_123" },
          title: { type: "string", example: "Makan Siang" },
          amount: { type: "number", example: 50000 },
          type: { type: "string", enum: ["income", "expense"], example: "expense" },
          category_id: { type: "integer", example: 1 },
          account_id: { type: "integer", nullable: true, example: 2 },
          description: { type: "string", nullable: true, example: "Nasi padang" },
          transaction_date: { type: "string", format: "date", example: "2026-12-02" },
          allocations: {
            type: "array",
            nullable: true,
            description: "Khusus income pada mode amplop (alokasi split)",
            items: {
              type: "object",
              properties: {
                category_id: { type: "integer" },
                amount: { type: "number" },
              },
            },
          },
        },
      },
      TransferInput: {
        type: "object",
        required: ["user_id", "amount", "from_category_id", "to_category_id", "transfer_date"],
        properties: {
          user_id: { type: "string", example: "firebase_uid_123" },
          amount: { type: "number", example: 100000 },
          from_category_id: { type: "integer", example: 1 },
          to_category_id: { type: "integer", example: 2 },
          transfer_date: { type: "string", format: "date", example: "2026-12-02" },
          note: { type: "string", nullable: true, example: "Pindah dana jajan" },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Cek status API",
        responses: {
          200: { description: "API berjalan normal" },
        },
      },
    },
    "/health/database": {
      get: {
        tags: ["Health"],
        summary: "Cek koneksi database PostgreSQL",
        responses: {
          200: { description: "Database terhubung" },
          500: { description: "Koneksi database gagal" },
        },
      },
    },
    "/dashboard": {
      get: {
        tags: ["Dashboard"],
        summary: "Ambil data ringkasan dashboard",
        parameters: [{ $ref: "#/components/parameters/UserIdQuery" }],
        responses: {
          200: { description: "Berhasil mengambil data dashboard" },
          400: { description: "User ID wajib diisi" },
        },
      },
    },
    "/accounts": {
      get: {
        tags: ["Accounts"],
        summary: "Daftar semua akun milik user",
        parameters: [{ $ref: "#/components/parameters/UserIdQuery" }],
        responses: { 200: { description: "Daftar akun" } },
      },
      post: {
        tags: ["Accounts"],
        summary: "Buat akun baru",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/AccountInput" } } },
        },
        responses: { 201: { description: "Akun berhasil dibuat" } },
      },
    },
    "/accounts/{id}": {
      get: {
        tags: ["Accounts"],
        summary: "Detail akun berdasarkan ID",
        parameters: [
          { $ref: "#/components/parameters/IdPath" },
          { $ref: "#/components/parameters/UserIdQuery" },
        ],
        responses: { 200: { description: "Detail akun" }, 404: { description: "Akun tidak ditemukan" } },
      },
      put: {
        tags: ["Accounts"],
        summary: "Update akun",
        parameters: [{ $ref: "#/components/parameters/IdPath" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/AccountInput" } } },
        },
        responses: { 200: { description: "Akun berhasil diperbarui" } },
      },
      delete: {
        tags: ["Accounts"],
        summary: "Hapus akun",
        parameters: [
          { $ref: "#/components/parameters/IdPath" },
          { $ref: "#/components/parameters/UserIdQuery" },
        ],
        responses: { 200: { description: "Akun berhasil dihapus" } },
      },
    },
    "/categories": {
      get: {
        tags: ["Categories"],
        summary: "Daftar semua kategori milik user",
        parameters: [{ $ref: "#/components/parameters/UserIdQuery" }],
        responses: { 200: { description: "Daftar kategori" } },
      },
      post: {
        tags: ["Categories"],
        summary: "Buat kategori baru",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CategoryInput" } } },
        },
        responses: { 201: { description: "Kategori berhasil dibuat" } },
      },
    },
    "/categories/{id}": {
      get: {
        tags: ["Categories"],
        summary: "Detail kategori",
        parameters: [
          { $ref: "#/components/parameters/IdPath" },
          { $ref: "#/components/parameters/UserIdQuery" },
        ],
        responses: { 200: { description: "Detail kategori" } },
      },
      put: {
        tags: ["Categories"],
        summary: "Update kategori",
        parameters: [{ $ref: "#/components/parameters/IdPath" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CategoryInput" } } },
        },
        responses: { 200: { description: "Kategori berhasil diperbarui" } },
      },
      patch: {
        tags: ["Categories"],
        summary: "Update sebagian data kategori",
        parameters: [{ $ref: "#/components/parameters/IdPath" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CategoryInput" } } },
        },
        responses: { 200: { description: "Kategori berhasil diperbarui" } },
      },
      delete: {
        tags: ["Categories"],
        summary: "Hapus kategori",
        parameters: [
          { $ref: "#/components/parameters/IdPath" },
          { $ref: "#/components/parameters/UserIdQuery" },
        ],
        responses: { 200: { description: "Kategori berhasil dihapus" } },
      },
    },
    "/transactions": {
      get: {
        tags: ["Transactions"],
        summary: "Daftar transaksi dengan filter opsional",
        parameters: [
          { $ref: "#/components/parameters/UserIdQuery" },
          { name: "type", in: "query", schema: { type: "string", enum: ["income", "expense"] } },
          { name: "category_id", in: "query", schema: { type: "integer" } },
          { name: "account_id", in: "query", schema: { type: "integer" } },
          { name: "start_date", in: "query", schema: { type: "string", format: "date" } },
          { name: "end_date", in: "query", schema: { type: "string", format: "date" } },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "page", in: "query", schema: { type: "integer" } },
          { name: "limit", in: "query", schema: { type: "integer" } },
        ],
        responses: { 200: { description: "Daftar transaksi" } },
      },
      post: {
        tags: ["Transactions"],
        summary: "Buat transaksi baru",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/TransactionInput" } } },
        },
        responses: { 201: { description: "Transaksi berhasil dibuat" } },
      },
    },
    "/transactions/{id}": {
      get: {
        tags: ["Transactions"],
        summary: "Detail transaksi",
        parameters: [
          { $ref: "#/components/parameters/IdPath" },
          { $ref: "#/components/parameters/UserIdQuery" },
        ],
        responses: { 200: { description: "Detail transaksi" } },
      },
      put: {
        tags: ["Transactions"],
        summary: "Update transaksi",
        parameters: [{ $ref: "#/components/parameters/IdPath" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/TransactionInput" } } },
        },
        responses: { 200: { description: "Transaksi berhasil diperbarui" } },
      },
      patch: {
        tags: ["Transactions"],
        summary: "Update sebagian transaksi",
        parameters: [{ $ref: "#/components/parameters/IdPath" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/TransactionInput" } } },
        },
        responses: { 200: { description: "Transaksi berhasil diperbarui" } },
      },
      delete: {
        tags: ["Transactions"],
        summary: "Hapus transaksi",
        parameters: [
          { $ref: "#/components/parameters/IdPath" },
          { $ref: "#/components/parameters/UserIdQuery" },
        ],
        responses: { 200: { description: "Transaksi berhasil dihapus" } },
      },
    },
    "/transfers": {
      get: {
        tags: ["Transfers"],
        summary: "Riwayat pemindahan dana",
        parameters: [{ $ref: "#/components/parameters/UserIdQuery" }],
        responses: { 200: { description: "Daftar transfer" } },
      },
      post: {
        tags: ["Transfers"],
        summary: "Buat pemindahan dana baru",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/TransferInput" } } },
        },
        responses: { 201: { description: "Transfer berhasil dibuat" } },
      },
    },
    "/transfers/{id}": {
      put: {
        tags: ["Transfers"],
        summary: "Update transfer",
        parameters: [{ $ref: "#/components/parameters/IdPath" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/TransferInput" } } },
        },
        responses: { 200: { description: "Transfer berhasil diperbarui" } },
      },
      delete: {
        tags: ["Transfers"],
        summary: "Hapus transfer",
        parameters: [
          { $ref: "#/components/parameters/IdPath" },
          { $ref: "#/components/parameters/UserIdQuery" },
        ],
        responses: { 200: { description: "Transfer berhasil dihapus" } },
      },
    },
    "/allocations": {
      get: {
        tags: ["Allocations"],
        summary: "Daftar alokasi",
        parameters: [{ $ref: "#/components/parameters/UserIdQuery" }],
        responses: { 200: { description: "Daftar alokasi" } },
      },
      post: {
        tags: ["Allocations"],
        summary: "Buat alokasi baru",
        responses: { 201: { description: "Alokasi berhasil dibuat" } },
      },
    },
    "/allocations/{id}": {
      get: {
        tags: ["Allocations"],
        summary: "Detail alokasi",
        parameters: [
          { $ref: "#/components/parameters/IdPath" },
          { $ref: "#/components/parameters/UserIdQuery" },
        ],
        responses: { 200: { description: "Detail alokasi" } },
      },
      put: {
        tags: ["Allocations"],
        summary: "Update alokasi",
        parameters: [{ $ref: "#/components/parameters/IdPath" }],
        responses: { 200: { description: "Alokasi berhasil diperbarui" } },
      },
      delete: {
        tags: ["Allocations"],
        summary: "Hapus alokasi",
        parameters: [
          { $ref: "#/components/parameters/IdPath" },
          { $ref: "#/components/parameters/UserIdQuery" },
        ],
        responses: { 200: { description: "Alokasi berhasil dihapus" } },
      },
    },
    "/calendar": {
      get: {
        tags: ["Calendar"],
        summary: "Ringkasan transaksi bulanan",
        parameters: [
          { $ref: "#/components/parameters/UserIdQuery" },
          { name: "month", in: "query", schema: { type: "integer" }, example: 12 },
          { name: "year", in: "query", schema: { type: "integer" }, example: 2026 },
        ],
        responses: { 200: { description: "Data kalender bulanan" } },
      },
    },
    "/tree": {
      get: {
        tags: ["Tree"],
        summary: "Struktur hierarki akun & kategori",
        parameters: [{ $ref: "#/components/parameters/UserIdQuery" }],
        responses: { 200: { description: "Data tree" } },
      },
    },
    "/chat": {
      post: {
        tags: ["Chat"],
        summary: "Kirim pesan ke Finora AI Assistant",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["user_id", "message"],
                properties: {
                  user_id: { type: "string", example: "firebase_uid_123" },
                  message: { type: "string", example: "Makan siang 50rb pakai BRI" },
                  language: { type: "string", enum: ["id", "en"], default: "id" },
                  history: { type: "array", items: { type: "object" } },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Balasan AI dan daftar aksi yang diusulkan" } },
      },
    },
    "/chat/execute": {
      post: {
        tags: ["Chat"],
        summary: "Eksekusi aksi yang disetujui user dari AI Chat",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["user_id", "actions"],
                properties: {
                  user_id: { type: "string", example: "firebase_uid_123" },
                  actions: { type: "array", items: { type: "object" } },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Hasil eksekusi aksi" } },
      },
    },
    "/chat/health": {
      get: {
        tags: ["Chat"],
        summary: "Cek status koneksi Gemini AI",
        responses: { 200: { description: "AI siap digunakan" } },
      },
    },
  },
};

module.exports = swaggerSpec;
