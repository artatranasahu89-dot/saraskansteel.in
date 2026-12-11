import prisma from "../../config/prisma";

export class CustomerService {
  static async getAll() {
    return prisma.customer.findMany({ orderBy: { createdAt: "desc" } });
  }

  static async create(data: any) {
    return prisma.customer.create({
      data: {
        customerNumber: "C" + Date.now().toString().slice(-5),
        name: data.name,
        mobile: data.mobile,
        email: data.email || null,
        address: data.address || null,
        gstNumber: data.gstNumber || null,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
        password: data.password || null,
        outstandingAmount: Number(data.outstandingAmount || 0),
        createdById: data.createdById || null,
      },
    });
  }

  static async delete(id: string) {
    return prisma.customer.delete({ where: { id } });
  }
}
