"use client";

import { ColumnDef } from "@tanstack/react-table";
import StatusBadge from "@/components/ui/StatusBadge";
import { FileText } from "lucide-react";

import { Button } from "@/components/ui/button";

import { Transfer } from "@/types/transfer";

import { generateTransferOrderPDF } from "./TransferOrderPDF";

interface Actions {
  onEdit: (transfer: Transfer) => void;
  onDelete: (id: string) => void;
  getDriverName: (id?: string) => string;
  getVehicleName: (id?: string) => string;
}


export function getTransferColumns({
  onEdit,
  onDelete,
  getDriverName,
  getVehicleName,
}: Actions): ColumnDef<Transfer>[] {
  return [
    {
      accessorKey: "date",
      header: "Date",
      size: 110,
    },

    {
      accessorKey: "time",
      header: "Time",
      size: 90,
    },

    {
      accessorKey: "transferType",
      header: "Type",
      size: 110,
    },

    {
      accessorKey: "clientName",
      header: "Client",
      size: 200,
    },

    {
      accessorKey: "flight",
      header: "Flight",
      size: 120,
      cell: ({ row }) =>
        row.original.flight || "-",
    },

    {
      accessorKey: "pickup",
      header: "Pickup",
      size: 220,
    },

    {
      accessorKey: "destination",
      header: "Destination",
      size: 220,
    },

    {
      id: "driver",
      header: "Driver",
      size: 170,
      cell: ({ row }) =>
        getDriverName(
          row.original.driverId
        ) || "Unassigned",
    },

    {
      id: "vehicle",
      header: "Vehicle",
      size: 170,
      cell: ({ row }) =>
        getVehicleName(
          row.original.vehicleId
        ) || "Unassigned",
    },

    {
      accessorKey: "price",
      header: "Price",
      size: 100,
      cell: ({ row }) =>
        `€${row.original.price.toFixed(2)}`,
    },

    {
      accessorKey: "status",
      header: "Status",
      size: 140,
      cell: ({ row }) => (
        <StatusBadge
          status={row.original.status}
        />
      ),
    },

    {
      id: "actions",
      header: "",
      enableSorting: false,
      size: 300,

      cell: ({ row }) => {
        const transfer =
          row.original;

        return (
          <div className="flex justify-end gap-2">

            <Button
              size="sm"
              onClick={() =>
                generateTransferOrderPDF(
                  transfer
                )
              }
              className="gap-2 bg-slate-900 text-white shadow-sm hover:bg-slate-800"
              title="Generate Transfer Order"
            >
              <FileText
                className="h-4 w-4"
              />

              Transfer Order
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                onEdit(transfer)
              }
            >
              Edit
            </Button>

            <Button
              size="sm"
              variant="destructive"
              onClick={() =>
                onDelete(
                  transfer.id
                )
              }
            >
              Delete
            </Button>

          </div>
        );
      },
    },
  ];
}