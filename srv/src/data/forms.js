/**
 * 表单定义元数据（演示版）。
 * 正式平台应将以下定义存入 sys_form / sys_form_field 等表，并支持版本发布。
 */
export const formDefinitions = {
  purchase_apply: {
    formKey: 'purchase_apply',
    formUuid: 'f1a9c2b0-6f3e-4c1a-9b21-000000000001',
    title: '采购申请',
    numberRule: { prefix: 'PA', seqLength: 4 },
    actions: ['view', 'create', 'update', 'delete'],
    fields: [
      { key: 'doc_no', label: '单据号', type: 'text', readonly: true, span: 8 },
      { key: 'title', label: '申请标题', type: 'text', required: true, span: 16 },
      {
        key: 'dept', label: '申请部门', type: 'select', required: true, span: 8,
        options: [
          { value: '采购部', label: '采购部' },
          { value: '生产部', label: '生产部' },
          { value: '行政部', label: '行政部' },
          { value: '财务部', label: '财务部' }
        ]
      },
      { key: 'amount', label: '申请金额（元）', type: 'number', required: true, span: 8 },
      { key: 'apply_date', label: '申请日期', type: 'date', required: true, span: 8 },
      {
        key: 'status', label: '状态', type: 'select', span: 8, defaultValue: 'draft',
        options: [
          { value: 'draft', label: '草稿' },
          { value: 'submitted', label: '已提交' },
          { value: 'approved', label: '已审批' }
        ]
      },
      { key: 'remark', label: '备注', type: 'textarea', span: 24 }
    ]
  },
  purchase_order: {
    formKey: 'purchase_order',
    formUuid: 'f1a9c2b0-6f3e-4c1a-9b21-000000000002',
    title: '采购订单',
    numberRule: { prefix: 'PO', seqLength: 4 },
    actions: ['view'],
    fields: [
      { key: 'doc_no', label: '订单号', type: 'text', readonly: true, span: 8 },
      { key: 'supplier', label: '供应商', type: 'text', required: true, span: 16 },
      { key: 'amount', label: '订单金额（元）', type: 'number', required: true, span: 8 },
      { key: 'order_date', label: '下单日期', type: 'date', required: true, span: 8 },
      {
        key: 'status', label: '状态', type: 'select', span: 8, defaultValue: 'draft',
        options: [
          { value: 'draft', label: '草稿' },
          { value: 'confirmed', label: '已确认' },
          { value: 'received', label: '已收货' }
        ]
      },
      { key: 'remark', label: '备注', type: 'textarea', span: 24 }
    ]
  },
  sales_order: {
    formKey: 'sales_order',
    formUuid: 'f1a9c2b0-6f3e-4c1a-9b21-000000000003',
    title: '销售订单',
    numberRule: { prefix: 'SO', seqLength: 4 },
    actions: ['view', 'create', 'update', 'delete'],
    fields: [
      { key: 'doc_no', label: '订单号', type: 'text', readonly: true, span: 8 },
      { key: 'customer', label: '客户名称', type: 'text', required: true, span: 16 },
      { key: 'amount', label: '订单金额（元）', type: 'number', required: true, span: 8 },
      { key: 'order_date', label: '下单日期', type: 'date', required: true, span: 8 },
      {
        key: 'status', label: '状态', type: 'select', span: 8, defaultValue: 'draft',
        options: [
          { value: 'draft', label: '草稿' },
          { value: 'confirmed', label: '已确认' },
          { value: 'shipped', label: '已发货' }
        ]
      },
      { key: 'remark', label: '备注', type: 'textarea', span: 24 }
    ]
  }
};

export const seedRecords = {
  purchase_apply: [
    {
      id: 'pa-001', doc_no: 'PA202612080001', title: '12月生产物料采购', dept: '采购部',
      amount: 128000, apply_date: '2026-12-08', status: 'submitted', remark: '生产急需，请优先处理',
      createdBy: 'buyer', createdAt: '2026-12-08 09:10'
    },
    {
      id: 'pa-002', doc_no: 'PA202612080002', title: '行政办公用品采购', dept: '行政部',
      amount: 8600, apply_date: '2026-12-07', status: 'draft', remark: '',
      createdBy: 'buyer', createdAt: '2026-12-07 15:32'
    },
    {
      id: 'pa-003', doc_no: 'PA202612070003', title: '财务凭证打印纸采购', dept: '财务部',
      amount: 3200, apply_date: '2026-12-07', status: 'approved', remark: '',
      createdBy: 'admin', createdAt: '2026-12-07 10:05'
    }
  ],
  purchase_order: [
    {
      id: 'po-001', doc_no: 'PO202612080001', supplier: '华东金属材料有限公司', amount: 96000,
      order_date: '2026-12-08', status: 'confirmed', remark: '分两批到货',
      createdBy: 'buyer', createdAt: '2026-12-08 10:20', dept: '采购部'
    },
    {
      id: 'po-002', doc_no: 'PO202612070002', supplier: '恒信办公设备有限公司', amount: 15600,
      order_date: '2026-12-07', status: 'received', remark: '',
      createdBy: 'buyer', createdAt: '2026-12-07 16:40', dept: '采购部'
    }
  ],
  sales_order: [
    {
      id: 'so-001', doc_no: 'SO202612080001', customer: '杭州云启科技有限公司', amount: 56000,
      order_date: '2026-12-08', status: 'confirmed', remark: '月底前发货',
      createdBy: 'sales', createdAt: '2026-12-08 09:45', dept: '销售部'
    },
    {
      id: 'so-002', doc_no: 'SO202612070002', customer: '宁波海川贸易有限公司', amount: 23800,
      order_date: '2026-12-07', status: 'shipped', remark: '',
      createdBy: 'admin', createdAt: '2026-12-07 14:18', dept: '销售部'
    }
  ]
};
