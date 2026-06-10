using System;
using System.IO;
using Autodesk.Revit.Attributes;
using Autodesk.Revit.DB;
using Autodesk.Revit.UI;

namespace ClashDetect
{
    [Transaction(TransactionMode.Manual)]
    public class ExportCommand : IExternalCommand
    {
        public Result Execute(ExternalCommandData commandData, ref string message, ElementSet elements)
        {
            UIApplication uiApp = commandData.Application;
            Document doc = uiApp.ActiveUIDocument.Document;

            try
            {
                string exportDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
                    "ClashDetect", "exports"
                );
                Directory.CreateDirectory(exportDir);

                string projectName = Path.GetFileNameWithoutExtension(doc.PathName);
                if (string.IsNullOrEmpty(projectName)) projectName = "UnnamedProject";

                IFCExportOptions ifcOptions = new IFCExportOptions();
                ifcOptions.FileVersion = IFCVersion.IFC2x3CV2;
                ifcOptions.ExportBaseQuantities = true;
                ifcOptions.AddOption("ExportInternalRevitPropertySets", "true");
                ifcOptions.AddOption("ExportIFCCommonPropertySets", "true");
                ifcOptions.AddOption("Use2DRoomBoundaryForVolume", "false");

                using (Transaction tx = new Transaction(doc, "Export IFC"))
                {
                    tx.Start();
                    doc.Export(exportDir, projectName, ifcOptions);
                    tx.RollBack(); // Export doesn't need a commit
                }

                string outputPath = Path.Combine(exportDir, projectName + ".ifc");
                TaskDialog.Show("ClashDetect", $"Export complete:\n{outputPath}");

                return Result.Succeeded;
            }
            catch (Exception ex)
            {
                message = ex.Message;
                return Result.Failed;
            }
        }
    }

    /// <summary>
    /// Adds the ClashDetect ribbon tab when Revit starts.
    /// </summary>
    public class ClashDetectApp : IExternalApplication
    {
        public Result OnStartup(UIControlledApplication application)
        {
            application.CreateRibbonTab("ClashDetect");
            RibbonPanel panel = application.CreateRibbonPanel("ClashDetect", "Export");

            string assemblyPath = typeof(ClashDetectApp).Assembly.Location;
            PushButtonData buttonData = new PushButtonData(
                "ExportModel",
                "Export Model",
                assemblyPath,
                typeof(ExportCommand).FullName
            );
            buttonData.ToolTip = "Export active Revit model to IFC for ClashDetect";
            panel.AddItem(buttonData);

            return Result.Succeeded;
        }

        public Result OnShutdown(UIControlledApplication application) => Result.Succeeded;
    }
}
