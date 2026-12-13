using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TeacherControl.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class PololetiUzavreni : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ClosedPololeti",
                columns: table => new
                {
                    Pololeti = table.Column<int>(type: "integer", nullable: false),
                    ClosedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ClosedById = table.Column<string>(type: "character varying(450)", maxLength: 450, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClosedPololeti", x => x.Pololeti);
                    table.CheckConstraint("CK_ClosedPololeti_Pololeti", "\"Pololeti\" >= 0");
                });

            migrationBuilder.CreateIndex(
                name: "IX_HistoricTitles_Pololeti_TeacherTitleId_WinningTeacherId",
                table: "HistoricTitles",
                columns: new[] { "Pololeti", "TeacherTitleId", "WinningTeacherId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClosedPololeti");

            migrationBuilder.DropIndex(
                name: "IX_HistoricTitles_Pololeti_TeacherTitleId_WinningTeacherId",
                table: "HistoricTitles");
        }
    }
}
