const {
  openDialog
} = window.api

export async function chooseSaveDirectory () {
  const savePaths = await openDialog({
    title: '选择文件保存文件夹',
    message: '选择文件保存文件夹',
    properties: [
      'openDirectory',
      'showHiddenFiles',
      'createDirectory',
      'noResolveAliases',
      'treatPackageAsDirectory',
      'dontAddToRecent'
    ]
  })
  if (!savePaths || !savePaths.length) {
    return undefined
  }
  return savePaths[0]
}
